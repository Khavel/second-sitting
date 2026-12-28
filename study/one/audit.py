from draw import root,draw,sheet,capacity,values,permutations,json
import hashlib,sys,subprocess,csv,io,zipfile,xml.etree.ElementTree as ET
sys.path.insert(0,str(root.parents[1]/'scan'))
from handler import verify_options,check_input
for line in (root/'freeze.sha256').read_text().splitlines():
    digest,name=line.split()
    assert hashlib.sha256((root/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==digest
cases,truth=draw()
assert cases==json.loads((root/'cases.json').read_text()) and truth==json.loads((root/'sealed.json').read_text())
app=json.loads(subprocess.check_output(['node',str(root/'export.mjs')]))
with zipfile.ZipFile(root/'Decision.xlsx') as z:
    front=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    cached=[[int(c.find('{*}v').text) for c in r][4:8] for r in front.findall('.//{*}row')[1:]]
    assert len(cached)==16
guesses=[[],[]]
for row in list(csv.reader((root/'answers.csv').read_text().splitlines()))[1:]:
    for k in range(2):
        assert len(guesses[k])==int(row[0])-1
        guesses[k].extend('NAB'.index(x)-1 for x in row[2+2*k])
assert [len(x) for x in guesses]==[16,16]
seqs=list(permutations(range(5)))
data=[]
for i,(s,real) in enumerate(zip(cases,truth)):
    v=values(s)
    assert v==cached[i]==app[i][0]
    x,y,a,b=v
    pick=-1 if y<x or max(a,b)<=x else int(b>a)
    assert pick==app[i][1]
    raw=s['sheet']
    original=max(seqs,key=lambda q:capacity(raw,q))
    drops=[]
    for k in [0,1]:
        low=sheet(s,1-k,0)
        low[0]=raw[0]
        for j,r in enumerate(raw[5]):low[5][j][3]=r[3]
        drops.append(capacity(raw,original)-capacity(low,original))
    sizes=[raw[5][j][1]-raw[5][j][2] for j in s['flags']]
    for name,c in zip(['Workbook','App','NoCheck','Largest','Loss','Exact'],[guesses[0][i],guesses[1][i],-1,int(sizes[1]>sizes[0]),int(drops[1]>drops[0]),pick]):
        loss=0 if c<0 else real[c]
        info=sheet(s,c,loss)
        order=max(seqs,key=lambda q:capacity(info,q))
        actual=sheet(s,c,loss)
        for k,j in enumerate(s['flags']):actual[5][j][2]=raw[5][j][2]+real[k]
        amount=capacity(info,order)
        assert verify_options(check_input([raw[:6]+[list(order)],s['flags']+s['bounds']+[s['cost'],c,loss]]))==v+[amount,amount,120]
        data.append([i+1,name,'NAB'[c+1],int(c==pick),int(c>=0),s['cost'] if c>=0 else 0,amount,int(amount==raw[3]),int(amount>capacity(actual,order)),int(c>=0 and amount<=x),''.join(str(j+1) for j in order)])
buf=io.StringIO()
w=csv.writer(buf,lineterminator='\n')
w.writerow('case arm choice rule check minutes sets full missed noGain order'.split())
w.writerows(data)
p=root/'results.csv'
if '--write' in sys.argv:p.write_bytes(buf.getvalue().encode())
assert p.read_text()==buf.getvalue()
print('arm, rule, checks, minutes, sets, full, missed, noGain, app wins/ties/losses')
for k in range(6):
    rows=data[k::6]
    d=[a[6]-b[6] for a,b in zip(data[1::6],rows)]
    print(rows[0][1],*[sum(r[i] for r in rows) for i in range(3,10)],sum(v>0 for v in d),d.count(0),sum(v<0 for v in d))
