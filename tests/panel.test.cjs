const test=require('node:test')
const assert=require('node:assert/strict')
const Panel=require('../web/panel')
const Sessions=require('../web/sessions')
const id='00000000-0000-4000-8000-000000000001'
const panel={host:[90,60,80,65,10],guests:[[0,90,null,61,75],[80,50,null,80,null]],method:'blend',seed:41,epochs:60}
const view={week:36,id,role:0,own:null,ids:[1,2,3,4,5],rev:2,until:1700000000000,panel}
const ai=new Map([[1,.8],[2,.25],[3,.9],[4,.6],[5,.1]])

test('room creation preserves ID alignment and discards unrelated fields and prior guest votes',()=>{
  const session={week:28,epochs:20,seed:42,method:'net',entries:[{id:4,host:0,guest:23},{id:1,host:90,guest:71}]}
  assert.deepEqual(Panel.ballot(session),{week:28,epochs:20,seed:42,method:'net',ids:[1,4],host:[90,0]})
  assert.equal(session.entries[0].id,4)
})

test('a partial group excludes the host, counts zero as a vote and leaves an empty cell unranked',()=>{
  const rows=Panel.scores(view,ai)
  assert.deepEqual(rows.map(x=>x.average),[40,70,null,70.5,75])
  assert.deepEqual(rows.map(x=>x.count),[2,2,0,2,1])
  assert.deepEqual(rows.map(x=>x.spread),[80,40,null,19,null])
  assert.deepEqual(Sessions.ranked(rows,'guest').map(r=>r.id),[5,4,2,1])
  assert.deepEqual(Panel.scores(view,ai,1).map(x=>x.guest),panel.guests[0])
  assert.equal(Panel.scores(view,ai,2)[0].average,40)
})

test('partial guest views cannot contain the host scores or any guest table',()=>{
  assert.equal(Panel.valid(view,id),true)
  const blind={...view,role:1,own:panel.guests[0]}
  assert.equal(Panel.valid(blind,id),false)
  assert.equal(Panel.valid({...blind,panel:undefined},id),true)
  assert.equal(Panel.valid({...view,ids:[1,1,3,4,5]},id),false)
  assert.equal(Panel.valid({...view,panel:{...panel,guests:[[101,0,0,0,0]]}},id),false)
  assert.equal(Panel.valid({...view,panel:{...panel,method:'invalid'}},id),false)
  assert.equal(Panel.valid(view,id+'x'),false)
})

test('shared picks compare the same set of rated and forecastable artists',()=>{
  const compare=points=>{
    const rows=Panel.scores(view,points)
    return Panel.overlap(Object.fromEntries(['host','guest','ai'].map(k=>[k,Sessions.ranked(rows,k)])))
  }
  assert.deepEqual(compare(ai),{size:4,k:3,host:[4,2],ai:[4,2]})
  assert.deepEqual(compare(new Map([[3,.2],[4,.1]])),{size:1,k:1,host:[4],ai:[4]})
  assert.deepEqual(compare(new Map()),{size:0,k:0,host:[],ai:[]})
})
