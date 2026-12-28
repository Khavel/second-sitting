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
    def test_deadlines(self):
        # Both commitments due at minute 20 are cumulative. Completion at 20 counts.
        sheet=[0,10,10,8,[[20,8,0],[20,0,9],[10,3,2]],[[0,8,0,0,10],[1,8,1,0,10]],[0,1]]
        self.assertEqual(api.verify(sheet),[6,6,2])  # 10 + 7 released - 2 - 9 committed
        self.assertEqual(api.verify([0,5,6,9,[[0,5,6]],[],[]]),[0,0,1])
        self.assertEqual(api.verify([0,5,6,9,[[0,6,6]],[],[]]),[-1,-1,1])
        self.assertEqual(api.verify([0,10,10,8,[[10,0,11]],sheet[5],[0,1]]),[-1,6,2])

    def queue(self):
        e=event()
        e['headers'].update({'content-type':'application/json','x-shift-consent':'verify'})
        return dict(e,rawPath='/verify',isBase64Encoded=False,body='[0,10,10,9,[[20,6,6]],[[0,9,1,0,10]],[0]]')

    @patch('handler.boto3.client')
    def test_numeric_only(self,client):
        e=self.queue()
        for i,bad in [(0,True),(1,3.2),(2,'10'),(3,0),(4,[]),(4,[[0,0,0]]),(5,[[1,8,9,0,1]]),
                      (5,[[0,1,0,0,1]]*9),(6,[0,0]),(6,[1]),(6,[False])]:
            s=json.loads(e['body'])
            s[i]=bad
            self.assertEqual(api.handler(dict(e,body=json.dumps(s)),None)['statusCode'],400)
        for t in ['{','[1]','[]'*1100,e['body'][:-1]+',4]']:
            self.assertGreaterEqual(api.handler(dict(e,body=t),None)['statusCode'],400)
        for name in ['origin','content-type','x-shift-consent']:
            copy=self.queue()
            del copy['headers'][name]
            self.assertGreaterEqual(api.handler(copy,None)['statusCode'],400)
        client.assert_not_called()

    @patch('handler.boto3.client')
    def test_shared_budget_no_bedrock(self,client):
        e=self.queue()
        self.assertEqual(json.loads(api.handler(e,None)['body']),[4,4,1])
        self.assertEqual(client.call_args.args[0],'dynamodb')
        self.assertEqual(client.call_count,1)
        db=client.return_value
        self.assertEqual(db.transact_write_items.call_args.kwargs['TransactItems'][0]['Update']['Key'],{'bucket':{'S':'lifetime'}})
        e.update(body=base64.b64encode(e['body'].encode()).decode(),isBase64Encoded=True)
        self.assertEqual(api.handler(e,None)['statusCode'],200)
        db.transact_write_items.side_effect=ClientError({'Error':{'Code':'TransactionCanceledException'}},'TransactWriteItems')
        self.assertEqual(api.handler(e,None)['statusCode'],429)
        db.converse.assert_not_called()

    @patch('handler.boto3.client')
    def test_one_check(self,client):
        sheet=[780,108,93,62,[[852,162,152]],[[1,51,6,805,15],[0,55,0,808,13],[0,40,5,813,12],[1,49,2,804,14],[0,62,6,783,17],[1,77,5,807,15],[1,74,5,784,20]],[4,6,1,3,0,2,5]]
        e=self.queue()
        e['body']=json.dumps([sheet,[1,5,9,9,5,0,0]])
        self.assertEqual(json.loads(api.handler(e,None)['body']),[48,48,57,48,57,57,5040])
        self.assertEqual(client.call_count,1)
        self.assertEqual(client.return_value.transact_write_items.call_count,1)
        client.return_value.converse.assert_not_called()
        self.assertEqual(api.verify_options([sheet,[1,5,9,9,5,0,3]])[4:6],[54,54])
        sheet[-1]=list(range(7))
        wrong=api.verify_options([sheet,[1,5,9,9,5,0,0]])
        self.assertLess(wrong[4],wrong[5])

    @patch('handler.boto3.client')
    def test_no_unbounded_checks(self,client):
        e=self.queue()
        sheet=[0,12,10,9,[[20,6,6]],[[0,9,1,0,10],[1,9,0,0,10]],[0,1]]
        for k,bad in [(0,1),(1,3),(2,9),(3,0),(4,21),(5,2),(6,3),(6,False),(6,'2')]:
            meta=[0,1,2,2,5,0,0]
            meta[k]=bad
            e['body']=json.dumps([sheet,meta])
            self.assertEqual(api.handler(e,None)['statusCode'],400)
        client.assert_not_called()

if __name__=='__main__':unittest.main()
