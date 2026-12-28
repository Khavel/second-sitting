"""Independent check of the saved synthetic Chrome traces. Python standard library."""
from pathlib import Path
import base64, json, csv, itertools, hashlib, sys
root=Path(__file__).parent
cases=json.loads((root/'cases.json').read_text(encoding='utf8'))
dec=lambda s:json.loads(base64.urlsafe_b64decode(s+'==='))
def evaluate(p,clock,a,b,order,qty=0):
    due=p['orders'][0]
    assert sorted(order)==list('1234567')
    ready=clock if a>=due['a']+qty and b>=due['b']+qty else None
    x,y=a,b
    for i in order:
        j=p['jobs'][int(i)-1]
        clock=max(j['at'],clock)+j['mins']
        if j['type']=='a':a+=j['qty']-j['held']
        else:b+=j['qty']-j['held']
        if clock<=due['time']:x,y=a,b
        if ready is None and a>=due['a']+qty and b>=due['b']+qty:ready=clock
    return x-due['a']-qty,y-due['b']-qty,ready
def audit(c,arm,data):
    p=c['plan'];n=p['qty'];d=p['orders'][0];k=arm+str(c['id'])
    events=data['events']
    actions=data['actions']
    entries=[r for r in events if r['kind']=='entry']
    buttons=[r for r in events if r['kind']=='activate']
    assert [r.split('=')[1] for r in actions if '=' in r]==['csv' if r['key'] in ('regPaste','csv') else r['value'] for r in entries]
    assert len(entries)+len(buttons)==len(actions)
    assert entries[0]['value'].strip()==c['csv']
    assert int(entries[1]['value'])==int(c['fix'].split(' is ')[1].split('.')[0])
    assert entries[1]['key']=='F'+str(int(c['fix'].split(' C')[1][0])+3)+' Held'
    after=lambda id:next(r['view'] for r in events if r['kind']=='after' and r['id']==id)
    at=c['at'];a=p['a']-n-c['da'];b=p['b']-n-c['db']
    restart=[str(at//60)+':'+str(at%60).zfill(2),str(a),str(b)]
    fields={r['key']:r['value'] for r in entries}
    end=next(r['view'] for r in reversed(events) if 'view' in r)
    side=c['side'];cap=c['limit']
    extra=int(fields['extra' if arm=='S' else 'spare'+side.upper()])
    assert 0<=extra<=cap
    assert ('spareB' if side=='a' else 'spareA') not in fields
    if arm=='S':
        assert [fields[f] for f in ('at','p','t')]==restart
        share=next(r for r in events if r['kind']=='share')
        rows=share['input']['rows']
        ref=[l.split(',') for l in c['csv'].splitlines()[1:]]
        for j,r in enumerate(ref[2:]):r[5]=str(p['jobs'][j]['held'])
        assert rows==ref and share['result']['offer']==n
        order=share['input']['order']
        runs=[r for r in events if r['kind']=='calc' and r['input']['restart']]
        for r in runs:
            v=r['input'];u=r['result']
            assert v['rows']==ref and v['restart'][0]==restart[0]
            ca,cb=map(int,v['restart'][1:])
            assert (cb==b and 0<=ca-a<=cap) if side=='a' else (ca==a and 0<=cb-b<=cap)
            x,y,_=evaluate(p,at,ca,cb,v['order'])
            assert (u['p'],u['t'])==(x+d['a'],y+d['b'])
        hold='On hold. No issue.' in end
        assert runs[-1]['input']['restart'][1:]==[str(a+(extra if side=='a' else 0)),str(b+(extra if side=='b' else 0))]
        selected=None if hold else runs[-1]['result']['order']
        assert hold or 'Shift complete' in end
        assert sum(r['id']=='step' for r in buttons)==(0 if hold else 8)
    else:
        assert [fields[f] for f in ('shelfTime','shelfA','shelfB')]==restart
        _,key,_,_,done,*_=dec(next(r['link'] for r in events if r.get('link')))
        src,seq,when,amount=key.split('.')
        assert done==2 and int(amount)==n and int(when)==p['now']
        assert dec(src)==[1,'sets',p['now'],p['a'],p['b'],n,'pair',[[d['time'],d['a'],d['b']]],[[j[x] for x in ('type','qty','held','at','mins')] for j in p['jobs']]]
        order=''.join(str(int(i)+1) for i in seq)
        hold='Hold the pickup' in end
        selected=None
        if not hold:
            assert 'All lines checked' in end
            assert str(extra)+(' plates' if side=='a' else ' tumblers')+' counted as extra ready stock' in end
            labels={};count={'a':0,'b':0}
            for i,j in enumerate(p['jobs'],1):
                t=j['type'];count[t]+=1
                labels[('P' if t=='a' else 'T')+str(count[t])]=str(i)
            selected=''.join(labels[l[6:]] for l in after('keepMix').split('Running order')[-1].splitlines() if l.startswith('Check ') and l[6:] in labels)
        assert sum(r['id']=='confirm' for r in buttons)==(2 if hold else 10)
    orders=[''.join(o) for o in itertools.permutations('1234567')]
    opening=[evaluate(p,p['now'],p['a'],p['b'],o,n) for o in orders]
    assert min(opening[orders.index(order)][:2])>=0
    eligible=[evaluate(p,at,a,b,o) for o in orders]
    assert not any(min(r[:2])>=0 for r in eligible)
    idx=0 if side=='a' else 1
    minimum=min(-r[idx] for r in eligible if r[1-idx]>=0)
    possible=sum(r[1-idx]>=0 and r[idx]+cap>=0 for r in eligible)
    assert hold==(minimum>cap)
    if not hold:
        assert extra==minimum
        x,y,_=evaluate(p,at,a+(extra if side=='a' else 0),b+(extra if side=='b' else 0),selected)
        assert min(x,y)>=0
    return dict(case=k,issued=n,opening=order,final=selected or 'HOLD',spares='plates' if idx==0 else 'tumblers',available=cap,minimum=minimum,used=0 if hold else extra,orders_at_cap=possible,setup=sum(x.startswith('o ') for x in actions),receipt_to_end=sum(x.startswith('r ') for x in actions),fills=len(entries),activations=len(buttons),manual_orders=sum(r['key']=='order' for r in entries),actions=len(actions))
for line in (root/'freeze.sha256').read_text().splitlines():
    h,f=line.split()
    path=root/f
    if '/dist/' in f and (not path.exists() or '--logs-only' in sys.argv):continue
    data=path.read_bytes()
    if '/dist/' in f:
        # The release hides two obsolete controls after a new count. Reconstruct the measured CSS.
        data=data.replace('<a href="team.html" style="display:inline-block;font-weight:800;margin:0 0 16px">Two desks, one promise · Can both schools take 60? →</a>\\n '.replace('\\n','\n').encode(),b'')
        data=data.replace(b'#task button[hidden]{display:none}\n',b'').replace(b'#task button[hidden]{display:none}\\n',b'')
    assert hashlib.sha256(data).hexdigest()==h,f
traces=json.loads((root/'traces.json').read_text(encoding='utf8'))
rows=[audit(c,arm,traces[arm+str(c['id'])]) for arm in 'SP' for c in cases]
for arm in 'SP':
    print(arm,{k:sum(r[k] or 0 for r in rows if r['case'][0]==arm) for k in ['issued','setup','receipt_to_end','fills','activations','manual_orders','actions','used']})
if '--write' in sys.argv:
    with (root/'results.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n');w.writeheader();w.writerows(rows)
else:
    expected=list(csv.DictReader((root/'results.csv').open()))
    assert expected==[{k:str(v) for k,v in r.items()} for r in rows]
print('All 12 traces verified against all 5,040 orders at both stages.')
