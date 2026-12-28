// Observe browser actions on these synthetic local pages only. No UI changes.
{
 const emit=data=>navigator.sendBeacon('/event',JSON.stringify(data))
 const key=x=>x.getAttribute('aria-label')||x.id||x.textContent.trim().slice(0,55)
 const seen=()=>document.body.innerText.trim().slice(0,2800)
 addEventListener('input',e=>{let x=e.target;if(x.type!=='checkbox'&&x.type!=='radio')emit({kind:'entry',key:key(x),value:x.value})},true)
 addEventListener('click',e=>{
   const x=e.target.closest('button,summary,a,input[type=checkbox],input[type=radio]')
   if(!x)return
   emit({kind:'activate',key:key(x),text:x.textContent.trim().slice(0,85),id:x.id})
   setTimeout(()=>{
     let link=document.querySelector('#carryURL')
     emit({kind:'after',id:x.id,view:seen(),...(x.id==='carryLink'&&link?{link:link.value.split('#carry=')[1]}:{})})
   },60)
 },true)
 addEventListener('load',()=>emit({kind:'open',page:location.pathname,view:seen()}))
}
