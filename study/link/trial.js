async page=>{
  // Run on a connected browser. Insert a copy of the input register and
  // a loopback sheet URL or the address of your deployed app in the config.
  const config=/*INPUT*/null
  const {app,base,csv,q,yes,id}=config
  const browser=page.context().browser()
  let ctx,t,stage='setup',attempt='',link=''
  const actions=[],trace={id,actions,navigations:0,links:0,starts:app?0:1}
  const current=()=>t.locator(app?'#mode':'#heading')
  const rev=async n=>current().filter({hasText:'Revision '+n}).waitFor({state:'visible',timeout:18000})
  const click=async (label,scope=t)=>{
    attempt=label
    await scope.getByRole('button',{name:label,exact:true}).click({timeout:10000})
    actions.push(label);attempt=''
  }
  const fill=async (label,f,value)=>{
    attempt=label;await f.fill(String(value),{timeout:10000});actions.push(label);attempt=''
  }
  const enter=async (address,width,height)=>{
    ctx=await browser.newContext({viewport:{width,height}})
    t=await ctx.newPage()
    trace.navigations++
    await t.goto(address,{timeout:16000})
  }
  try{
    await enter(base,1280,920)
    await fill('Paste register',t.locator(app?'#regPaste':'#csv'),csv)
    const expected=csv.trim().split('\n').slice(1).flatMap(row=>row.split(','))
    if(app){
      await t.locator('#regTeam').waitFor({state:'visible',timeout:8000})
      const seen=await t.locator('#regTable input').evaluateAll(nodes=>nodes.map(el=>el.value))
      if(seen.join('|')!==expected.join('|'))throw Error('Row discrepancy')
    }else{
      await t.locator('#preview').filter({hasText:q+' available'}).waitFor({state:'visible',timeout:8000})
      if((await t.locator('#csv').inputValue()).trim()!==csv.trim())throw Error('Row discrepancy')
    }
    await click(app?'I verified every row · Start two desks on AWS →':'Confirm opening')
    await rev(0)
    const scope=app?t.locator('article').first():t.locator('#controls')
    if(+await scope.getByLabel('Sets requested',{exact:true}).inputValue()!==q)throw Error('Quantity discrepancy')
    await click('Reserve sets',scope);await rev(1)
    for(const name of ['Plates','Tumblers'])await fill(name,scope.getByLabel(name,{exact:true}),q)
    await click('Check packing',scope);await rev(2)
    if(await t.getByLabel('New arrival',{exact:true}).inputValue()!=='14:51')throw Error('Check ETA')
    await click('Report delay');await rev(3)
    await click(yes?'Group agreed to 15:31':'Group declined · Keep 15:30');await rev(4)
    link=app?await t.locator('#open').getAttribute('href'):base
    trace.links=1;trace.before=actions.length
    await ctx.close();ctx=null
    stage='takeover'
    await enter(link,390,844);link=''
    await rev(4)
    const log=t.locator('#receipt')
    trace.received=await log.innerText()
    if(yes){
      await click('Confirm pickup · '+q+' sets')
    }else{
      if(app&&!await t.getByLabel('Verified on shelf',{exact:true}).isVisible()){
        attempt='Reduce or cancel'
        await t.locator('details.change summary').click({timeout:6000})
        actions.push(attempt);attempt=''
      }
      await fill('Verified on shelf',t.getByLabel('Verified on shelf',{exact:true}),q)
      await click('Confirm cancellation')
    }
    await rev(5)
    attempt='Refresh';await t.reload();actions.push(attempt);attempt=''
    await rev(5)
    trace.final=await log.innerText()
    trace.decision=await t.locator(app?'#forecast':'#sheet').innerText()
    trace.after=actions.length-trace.before
    if(app&&config.retest)trace.summary=await t.locator("#takeover").innerText()
    trace.width=await t.evaluate(()=>document.documentElement.scrollWidth)
    await t.screenshot({path:'work/link/'+id+'.png',fullPage:true})
    return trace
  }catch(e){
    trace.failure={stage,attempt,reason:String(e).split('\n')[0].replace(/https?:\S+/g,'[address]').slice(0,120)}
    if(t&&!t.isClosed())trace.visible=(await t.locator('body').innerText()).slice(0,500)
    return trace
  }finally{if(ctx)await ctx.close()}
}
