import base64
import json
import os
import unittest
from unittest.mock import patch, MagicMock
from botocore.exceptions import ClientError
import handler as api

sheet=dict(now='14:00',plates=120,tumblers=120,request=60,pickups=[['15:30',180,180]],
           crates=[['P',60,0,'14:00',20],['T',60,0,'14:50',20]])
origin='https://example.org'
# Minimal header for transport tests only. Never sent to a service.
data=bytes.fromhex('ffd8ffc0000b080100010001011100')+bytes(256)+bytes.fromhex('ffd9')
def event():
    return dict(rawPath='/scan',requestContext=dict(http=dict(method='POST',sourceIp='192.0.2.1')),
        headers={'origin':origin,'content-type':'image/jpeg','x-shift-consent':'review'},
        body=base64.b64encode(data).decode(),isBase64Encoded=True)

@patch.dict(os.environ,dict(ORIGIN=origin,TABLE='counters',SALT='test'))
class TestScan(unittest.TestCase):
    def test_strict_output(self):
        for x in [None,{},dict(sheet,notes='private'),dict(sheet,crates=[[1,2]]),dict(sheet,pickups=[])]:
            with self.assertRaises(ValueError):api.clean(json.dumps(x))
        self.assertIsNone(api.clean(json.dumps(dict(sheet,now='24:00',plates=True)))['plates'])
        self.assertEqual(api.clean(json.dumps(sheet)),sheet)

    @patch('handler.boto3.client')
    def test_no_consent_or_invalid_image(self,client):
        for key,value in [('body','a'),('rawPath','/'),('headers',{}),('isBase64Encoded',False)]:
            self.assertGreaterEqual(api.handler(dict(event(),**{key:value}),None)['statusCode'],400)
        for key in ['origin','content-type','x-shift-consent']:
            e=event();del e['headers'][key]
            self.assertGreaterEqual(api.handler(e,None)['statusCode'],400)
        client.assert_not_called()

    @patch('handler.boto3.client')
    def test_limit_blocks_inference(self,client):
        db=MagicMock()
        db.transact_write_items.side_effect=ClientError({'Error':{'Code':'TransactionCanceledException'}},'TransactWriteItems')
        client.return_value=db
        self.assertEqual(api.handler(event(),None)['statusCode'],429)
        self.assertEqual(client.call_count,1)
        db.converse.assert_not_called()

    @patch('handler.boto3.client')
    def test_constrained_result_and_counter(self,client):
        db,bed=MagicMock(),MagicMock()
        client.side_effect=[db,bed]
        bed.converse.return_value=dict(stopReason='end_turn',output=dict(message=dict(content=[{'text':json.dumps(sheet)}])),usage={})
        response=api.handler(event(),None)
        self.assertEqual(json.loads(response['body']),sheet)
        self.assertEqual(response['headers']['cache-control'],'no-store')
        writes=db.transact_write_items.call_args.kwargs['TransactItems']
        self.assertEqual(len(writes),3)
        self.assertEqual(writes[0]['Update']['ExpressionAttributeValues'][':max']['N'],'300')
        self.assertNotIn('192.0.2.1',str(writes))
        self.assertEqual(bed.converse.call_args.kwargs['modelId'],api.PROFILE)

    def test_truncation(self):
        client=MagicMock();client.converse.return_value={'stopReason':'max_tokens'}
        with self.assertRaises(ValueError):api.scan(client,data)
if __name__=='__main__':unittest.main()
