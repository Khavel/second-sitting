import unittest
from unittest.mock import Mock, patch
from handler import initial, apply, capacity, storage, gate, LIMIT, ClientError
import json

class Desk(unittest.TestCase):
    def setUp(self):
        self.plan=[120,180,930,890,20]
        self.s=initial(self.plan)
    def test_capacity(self):
        self.assertEqual(capacity(self.plan)[0],60)
        self.assertEqual(capacity([120,210,930,855,10])[0],90)
        self.assertEqual(capacity([120,180,930,855,10])[0],120)
    def test_expiry(self):
        db=Mock()
        db.get_item.return_value={'Item':{'expiresAt':{'N':'100'}}}
        self.assertEqual(storage(db,'T','r',[0]*6,100)['status'],'expired')
        db.put_item.assert_not_called()
    def test_race(self):
        db=Mock()
        def row():
            return dict(Item=dict(revision={'N':str(self.s['rev'])},expiresAt={'N':'10000'},payload={'S':json.dumps(self.s)}))
        original=row()
        apply(self.s,[1,0,1,1,60,0])
        db.get_item.side_effect=[original,row()]
        db.put_item.side_effect=ClientError({'Error':{'Code':'ConditionalCheckFailedException'}},'PutItem')
        result=storage(db,'T','r',[2,0,1,0,60,0],100)
        self.assertEqual((result['status'],result['available']),('stale',0))
    def test_count(self):
        for event,expected in [([1,0,1,0,60,0],'ok'),([2,1,2,0,60,58],'ok'),([3,2,3,0,0,0],'short'),
                ([4,2,2,0,60,60],'ok'),([5,3,3,0,0,0],'ok'),([5,3,3,0,0,0],'repeat'),
                ([6,4,4,0,59,60],'ok'),([7,5,4,0,58,60],'invalid'),([8,5,4,0,60,60],'ok')]:
            self.assertEqual(apply(self.s,event)['status'],expected)
        self.assertEqual(self.s['desks'][0],[60]*6)
        self.assertEqual(self.s['events'][1][-1],58)
        self.assertEqual(apply(self.s,[0]*6)['available'],0)
    def test_quota(self):
        self.assertEqual(LIMIT,3000)
        db=Mock()
        db.transact_write_items.side_effect=ClientError({'Error':{'Code':'TransactionCanceledException'},
            'CancellationReasons':[{'Code':'ConditionalCheckFailed'}]},'TransactWriteItems')
        with patch.dict('os.environ',{'SALT':'test'}):
            with self.assertRaises(ClientError):gate(db,'T',100,'test')
        self.assertEqual(db.transact_write_items.call_count,1)
    def test_validation(self):
        for e in [[1,0,1,0,-1,0],[1,0,1,0,True,0],['school',0,1,0,60,0],[0,0,1,0,60,0,0]]:
            with self.assertRaises(ValueError):apply(self.s,e)
if __name__=='__main__':unittest.main()
