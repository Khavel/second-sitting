"""Second Sitting shared rehearsal. One revision per shift, fixed simulation clock."""
import json
import os
import re
import secrets
import time
from itertools import combinations
from hashlib import sha256
import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

LIMIT = 3000
BOUNDS = [(60,240),(60,360),(880,1020),(840,960),(5,30)]

def numbers(value, bounds):
    if type(value) is not list or len(value)!=len(bounds) or not all(
        type(x) is int and low<=x<=high for x,(low,high) in zip(value,bounds)):
        raise ValueError('counts')

def capacity(plan,prefix=0):
    """Simulate all distinct interleavings. Only pieces checked by the deadline count."""
    opening,firm,due,arrival,duration=plan
    best=-1
    order=[]
    for cups in combinations(range(7),3):
        if cups[0]<prefix:
            continue
        at=840
        p=t=opening
        steps=[]
        for i in range(7):
            start=max(at,arrival if i in cups else 840)
            at=start+duration
            if at>due:
                break
            if i in cups:
                t+=60
            else:
                p+=60
            steps.append([int(i in cups),start,at])
        score=min(opening,p-firm,t-firm)
        if score>best or not order:
            best=score
            order=steps
    return max(0,best),order

def initial(plan):
    numbers(plan,BOUNDS)
    return dict(plan=plan[:],rev=0,held=[0,0],events=[],desks=[[0,0,0,0,0,0] for _ in range(2)])

def risk(s):
    stock,firm,due,arrival,d=s['plan']
    locked=sum(x[0] for x in s['desks'])+sum(s.get('held',[0,0]))
    need=max(0,firm+locked-stock)
    pairs=(need+59)//60
    prefix=s.get('prefix',0)
    earliest=max(840+(max(prefix,pairs)+pairs)*d,arrival+pairs*d) if pairs else 840
    possible=max((k for k in range(1,4) if max(840+(max(prefix,k)+k)*d,arrival+k*d)<=due),default=0)
    return max(0,need-60*possible),earliest if pairs<=3 and earliest<=1020 else None

def snapshot(s,status):
    cap,order=capacity(s['plan'],s.get('prefix',0))
    held=s.get('held',[0,0])
    left=cap-sum(d[0] for d in s['desks'])-sum(held)
    shortage,remedy=risk(s)
    return dict(status=status,rev=s['rev'],available=max(0,left),plan=s['plan'][:],
                shortage=shortage,remedy=remedy if shortage else None,
                held=held[:],desks=[d[:] for d in s['desks']],events=[e[:] for e in s['events']],order=order)

def validate(e):
    numbers(e,[(0,9007199254740991),(0,100),(0,15),(0,1),(0,1020),(0,240)])
    _,_,op,_,a,b=e
    if op in (10,11):
        raise ValueError('operation')
    if op in (5,6,12,13,14):
        numbers([a],[BOUNDS[{5:0,6:2,12:3,13:2,14:2}[op]]])
    elif a>240:
        raise ValueError('count')

def apply(s,e):
    validate(e)
    ident,rev,op,which,a,b=e
    def reply(status):
        return snapshot(s,status)
    if op==7:
        return dict(status='offline',rev=-1,available=-1)
    if op==0:
        return reply('read')
    for prev in s['events']:
        if prev[0]==ident:
            return reply('repeat' if e==prev else 'id_conflict')
    if rev!=s['rev']:
        return reply('stale')
    if rev>=64:
        return reply('full')
    d=s['desks'][which]
    n,p,t,out,rp,rt=d
    if op==1:
        if risk(s)[0]:
            return reply('risk')
        if a>reply('read')['available']:
            return reply('hold')
        if not a or n or b:
            return reply('invalid')
        d[0]=a
    elif op==2:
        if not n or out or max(a,b)>n:
            return reply('invalid')
        d[1:3]=[a,b]
    elif op==12:
        if b or a<=s['plan'][3]:
            return reply('invalid')
        s['plan'][3]=a
    elif op==13:
        # Explicit consent for the exact proposed deadline, tied to this revision.
        shortage,remedy=risk(s)
        if s.get('fixed') or b!=1 or not shortage or a!=remedy:
            return reply('invalid')
        s['plan'][2]=a
    elif op==14:
        # The booking cannot move. A refusal survives rechecks and handover.
        if s.get('fixed') or not risk(s)[0] or a!=s['plan'][2] or b!=1:
            return reply('invalid')
        s['fixed']=True
    elif op==15:
        # Commit a physical prefix only once, before a new driver report.
        _,_,due,arrival,duration=s['plan']
        if (s.get('prefix') or a not in (2,3) or b!=1 or duration!=20 or due<900
                or arrival<890 or any(x[2] in (12,13,14) for x in s['events'])):
            return reply('invalid')
        s['prefix']=a
    elif op==3:
        if risk(s)[0]:
            return reply('risk')
        if not n or out or a or b:
            return reply('invalid')
        if min(p,t)!=n:
            return reply('short')
        d[3]=n
    elif op==4:
        if not out or max(a,b)>out or a<rp or b<rt:
            return reply('invalid')
        d[4:]=[a,b]
    elif op==8:
        # Keep a checked pairs. Only b independently verified spare pairs
        # can be offered again. Missing pieces continue to consume capacity.
        if out or a>=n or a>min(p,t) or b>n-a:
            return reply('invalid')
        s.setdefault('held',[0,0])[which]+=n-a-b
        d[:3]=[a,a,a]
    elif op==9:
        if b or not a or a>s.get('held',[0,0])[which]:
            return reply('invalid')
        s['held'][which]-=a
    elif op in (5,6):
        if s.get('fixed') or s.get('prefix') or any(row[0] for row in s['desks']) or any(s.get('held',[])) or b:
            return reply('invalid')
        s['plan'][0 if op==5 else 2]=a
    else:
        return reply('invalid')
    s['events'].append(e[:])
    s['rev']+=1
    return reply('ok')

def gate(db,table,now,source):
    hour=now//3600
    key=sha256((os.environ['SALT']+str(hour)+source).encode()).hexdigest()
    def inc(k,limit,temporary=True):
        values={':i':{'N':'1'},':max':{'N':str(limit)}}
        expr='ADD hits :i'
        if temporary:
            values[':end']={'N':str(now+7200)}
            expr='SET expiresAt=:end '+expr
        return {'Update':dict(TableName=table,Key={'bucket':{'S':k}},UpdateExpression=expr,
            ConditionExpression='attribute_not_exists(hits) OR hits < :max',ExpressionAttributeValues=values)}
    items=[inc('total',LIMIT,False),inc('h'+str(hour),360),inc('v'+key,120)]
    for attempt in range(4):
        try:
            db.transact_write_items(TransactItems=items)
            return
        except ClientError as err:
            reasons={r.get('Code') for r in err.response.get('CancellationReasons',[])}
            if (attempt==3 or err.response['Error']['Code']!='TransactionCanceledException'
                    or 'TransactionConflict' not in reasons or 'ConditionalCheckFailed' in reasons):
                raise
            time.sleep((25*2**attempt+secrets.randbelow(35))/1000)

def storage(db,table,room,e,now,plan=None):
    if plan is not None:
        s=initial(plan)
        key={'bucket':{'S':'r'+secrets.token_hex(16)}}
        expiry=now+86400
        guard=dict(ConditionExpression='attribute_not_exists(#pk)',ExpressionAttributeNames={'#pk':'bucket'})
        view=snapshot(s,'created')
    else:
        key={'bucket':{'S':'r'+room}}
        row=db.get_item(TableName=table,Key=key,ConsistentRead=True).get('Item')
        if not row or int(row['expiresAt']['N'])<=now:
            return dict(status='expired')
        expiry=int(row['expiresAt']['N'])
        s=json.loads(row['payload']['S'])
        guard=dict(ConditionExpression='revision=:v AND expiresAt>:now',
                   ExpressionAttributeValues={':v':row['revision'],':now':{'N':str(now)}})
        view=apply(s,e)
        if view['status']!='ok':
            return view
    try:
        db.put_item(TableName=table,Item=dict(**key,revision={'N':str(s['rev'])},
                    expiresAt={'N':str(expiry)},payload={'S':json.dumps(s,separators=(',',':'))}),**guard)
    except ClientError as err:
        if err.response['Error']['Code']!='ConditionalCheckFailedException' or plan is not None:
            raise
        # A concurrent write won. Return its receipt or report a stale revision. Never auto-approve.
        row=db.get_item(TableName=table,Key=key,ConsistentRead=True).get('Item')
        if not row or int(row['expiresAt']['N'])<=now:
            return dict(status='expired')
        current=json.loads(row['payload']['S'])
        if current['rev']<=e[1]:
            return dict(status='retry')
        return apply(current,e)
    if plan is not None:
        view['room']=key['bucket']['S'][1:]
    return view

def handler(event,context):
    def send(code,data):
        return dict(statusCode=code,headers={'content-type':'application/json','cache-control':'no-store'},
                    body=json.dumps(data,separators=(',',':')))
    req=event.get('requestContext',{}).get('http',{})
    h=event.get('headers') or {}
    if (req.get('method')!='POST' or event.get('rawPath')!='/team' or
        h.get('origin')!=os.environ['ORIGIN'] or h.get('content-type')!='application/json' or
        h.get('x-shift-consent')!='team' or event.get('isBase64Encoded')):
        return send(403,{})
    try:
        body=event.get('body')
        if type(body) is not str or len(body)>384:
            raise ValueError()
        data=json.loads(body)
        if type(data) is not dict:
            raise ValueError()
        if set(data)=={'plan'}:
            numbers(data['plan'],BOUNDS)
        elif set(data)=={'room','event'} and re.fullmatch('[a-f0-9]{32}',data['room']):
            validate(data['event'])
        else:
            raise ValueError()
        table=os.environ['TABLE']
        now=int(time.time())
        db=boto3.client('dynamodb',config=Config(connect_timeout=2,read_timeout=4,retries={'total_max_attempts':1}))
        gate(db,table,now,req['sourceIp'])
        result=storage(db,table,data.get('room'),data.get('event'),now,data.get('plan'))
        return send(200,result)
    except (ValueError,TypeError,KeyError,RecursionError):
        return send(400,{})
    except ClientError as err:
        if err.response['Error']['Code']=='TransactionCanceledException':
            return send(429,{'status':'limited'})
        return send(503,{})
    except Exception:
        return send(503,{})
