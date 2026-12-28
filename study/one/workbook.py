"""Readable, recalculable five-crate spreadsheet with cached formula values."""
from draw import root,values,sheet,capacity,permutations,json
import xlsxwriter,datetime
cases=json.loads((root/'cases.json').read_text())
book=xlsxwriter.Workbook(root/'Decision.xlsx')
book.set_properties({'created':datetime.datetime(2026,12,28)})
header=book.add_format({'bg_color':'#173A99','font_color':'white','bold':True})
num=book.add_format({'font_color':'#116345','bold':True})
front=book.add_worksheet('Choices')
front.set_column(0,8,18)
front.write_row(0,0,['Shift','Check minutes','Record A','Record B','Offer now','Worst if checked','Clean A','Clean B','Requested'],header)
for index,s in enumerate(cases,1):
    w=book.add_worksheet('R'+str(index))
    w.set_column(0,6,15)
    w.set_column(7,28,12)
    w.freeze_panes(11,1)
    now,a,b,q,orders,jobs,_=s['sheet']
    due,p,t=orders[0]
    w.write_row(0,0,['Now (min)','Plates','Tumblers','Request','Deadline','Plates due','Tumblers due','Check time'],header)
    w.write_row(1,0,[now,a,b,q,due,p,t,s['cost']])
    w.write_row(3,0,['Crate','Type 0=plate','Quantity','Held','Arrival','Minutes','Risk','Max loss'],header)
    for k,j in enumerate(jobs):
        flag=s['flags'].index(k) if k in s['flags'] else -1
        w.write_row(4+k,0,[k+1,*j,'AB'[flag] if flag>=0 else '-',s['bounds'][flag] if flag>=0 else 0])
    w.write_row(10,0,['Order']+['Finish '+str(i+1) for i in range(5)]+['After '+str(i+1) for i in range(5)]+['Now','Worst','Clean A','Clean B'],header)
    data=[sheet(s),sheet(s,0,s['bounds'][0]),sheet(s,0,0),sheet(s,1,0)]
    for row,seq in enumerate(permutations(range(5)),12):
        w.write(row-1,0,''.join(str(k+1) for k in seq))
        for mode,cols in enumerate(['BCDEF','GHIJK']):
            clock=now+mode*s['cost']
            prev='$A$2'+('+$H$2' if mode else '')
            for k,col in zip(seq,cols):
                clock=max(clock,jobs[k][3])+jobs[k][4]
                w.write_formula(col+str(row),f'=MAX({prev},E{k+5})+F{k+5}',None,clock)
                prev=col+str(row)
        for mode,col in enumerate('LMNO'):
            terms=[]
            for kind,initial,demand in [(0,'B','F'),(1,'C','G')]:
                line=f'{initial}2-{demand}2'
                for k,finish in zip(seq,'GHIJK' if mode else 'BCDEF'):
                    j=k+5
                    loss=f'H{j}' if mode<2 else f'IF(G{j}="{chr(63+mode)}",0,H{j})'
                    line+=f'+IF(AND(B{j}={kind},{finish}{row}<=E2),C{j}-D{j}-{loss},0)'
                terms.append(line)
            w.write_formula(col+str(row),'=MAX(-1,MIN(B2,C2,D2,'+','.join(terms)+'))',None,capacity(data[mode],seq))
    front.write_row(index,0,[index,s['cost'],*['C'+str(k+1) for k in s['flags']]])
    for offset,(col,val) in enumerate(zip('LMNO',values(s))):
        front.write_formula(index,4+offset,f'=MAX(R{index}!{col}12:{col}131)',num,val)
    front.write(index,8,q)
front.freeze_panes(1,1)
book.close()
