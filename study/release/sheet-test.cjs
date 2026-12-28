'use strict'
const assert = require('node:assert/strict')
const run = require('./sheet.cjs')
const plan = [120,180,900,870,10]
const empty=[0,0,0,0,0,0]
let d0=empty, d1=empty, held=[0,0], rev=0, free=120
const events=[], expected=[]
function step(event,status,change={}) {
  events.push(event)
  if (status==='ok') rev++
  d0=change.d0??d0
  d1=change.d1??d1
  held=change.held??held
  free=change.free??free
  expected.push(status==='offline'?{status,rev:-1,available:-1,desks:null,held:null}:
    {status,rev,available:free,desks:[d0,d1],held})
}
step([0,5,0,0,0,0],'read')
step([1,0,8,1,0,0],'invalid')
step([1,0,1,1,90,0],'ok',{free:30,d1:[90,0,0,0,0,0]})
step([2,1,2,1,66,50],'ok',{d1:[90,66,50,0,0,0]})
step([3,2,3,1,0,0],'short')
step([3,2,8,1,51,0],'invalid')
step([3,2,8,1,50,41],'invalid')
step([3,2,8,1,-1,1],'invalid')
step([3,2,8,1,50,-1],'invalid')
step([3,2,8,1,50,25],'ok',{d1:[50,50,50,0,0,0],held:[0,15],free:55})
step([3,2,8,1,50,25],'repeat')
step([3,2,8,1,50,24],'id_conflict')
step([3,2,7,1,50,25],'offline')
step([4,2,1,0,56,0],'stale')
step([4,3,1,1,56,0],'hold')
step([4,3,1,1,55,0],'invalid')
step([4,3,1,0,55,0],'ok',{free:0,d0:[55,0,0,0,0,0]})
step([5,4,8,0,0,7],'ok',{free:7,d0:empty,held:[48,15]})
step([6,5,1,0,7,0],'ok',{free:0,d0:[7,0,0,0,0,0]})
step([7,6,8,0,0,0],'ok',{d0:empty,held:[55,15]})
step([8,7,8,1,50,0],'invalid')
step([8,7,3,1,0,0],'ok',{d1:[50,50,50,50,0,0]})
step([9,8,8,1,0,50],'invalid')
step([9,8,9,1,16,0],'invalid')
step([9,8,9,1,0,0],'invalid')
step([9,8,9,1,5,1],'invalid')
step([9,8,9,1,5,0],'ok',{free:5,held:[55,10]})
step([10,9,4,1,49,45],'ok',{d1:[50,50,50,50,49,45]})
step([11,10,4,1,48,50],'invalid')
step([11,10,9,0,55,0],'ok',{free:60,held:[0,10]})
step([12,11,9,1,10,0],'ok',{free:70,held:[0,0]})
step([12,11,9,1,10,0],'repeat')
step([13,12,1,0,70,0],'ok',{free:0,d0:[70,0,0,0,0,0]})
step([14,13,8,0,0,70],'ok',{free:70,d0:empty})
step([15,14,0,0,0,0],'read')
const cases=[{id:80,kind:'check',plan,request:90,events},{id:81,kind:'independent',plan,request:45,events}]
const [one,two,...reads]=run([...cases,...[859,860,879,880,899,900].map(due=>({
  plan:[120,180,due,840,10],request:1,events:[[0,0,0,0,0,0]]}))])
assert.deepEqual(one,expected)
assert.deepEqual(two,expected)
assert.deepEqual(reads.map(r=>r[0].available),[0,0,0,60,60,120])
console.log('Passed two independent '+events.length+'-event sequences and six timing boundaries.')
