const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const S=require('../web/sessions')
const html=readFileSync(join(__dirname,'../index.html'),'utf8')
const model=JSON.parse(html.match(/id="dataset">([^<]+)<\/script>/)[1]).scout
const settings={week:28,id:0,predictor:'net',preset:'Balanced',custom:true,weights:[13,6,5,1,50,7],view:'scores',order:'gaps'}
const saved=new Set([0,3])
const ratings=new Map([[36,new Map([[0,0]])],[28,new Map([[0,100],[3,60]])]])
const session={week:28,method:'net',seed:4294967295,epochs:160,
  entries:[{id:239,host:0,guest:100},{id:0,host:null,guest:0}]}

test('all weekly overrides, zero values, custom weights and selection round trip',()=>{
  const value=JSON.parse(JSON.stringify(S.snapshot(settings,saved,ratings)))
  const restored=S.validate(value,model)
  assert.deepEqual(restored.settings,settings)
  assert.deepEqual(restored.saved,saved)
  assert.deepEqual(restored.ratings.get(36),ratings.get(36))
  assert.deepEqual(restored.ratings.get(28),ratings.get(28))
  assert.equal(restored.ratings.get(12).size,0)
  for(const patch of [{saved:[0,0]},{saved:[240]},{week:'28'},{preset:'constructor'},
    {weights:[13,6,5,1,51,7]},{ratings:[[28,0,101]]},{ratings:[[36,1,3]]}]){
    assert.equal(S.validate({...value,...patch},model),null)
  }
})

test('invites omit guest values and preserve a fixed ordering independent of priority',()=>{
  const a=S.pack(session)
  assert.match(a,/^[\w-]+$/)
  assert.equal(S.pack({...session,entries:[...session.entries].reverse()}),a)
  assert.deepEqual(S.unpack(a),{week:28,method:'net',seed:4294967295,epochs:160,reply:false,
    entries:[{id:0,host:null,guest:null},{id:239,host:0,guest:null}]})
  const b=S.pack(session,true)
  assert.notEqual(a,b)
  assert.deepEqual(S.unpack(b).entries,session.entries.slice().reverse())
  assert.ok(S.unpack(b).reply)
})

test('the whole catalog fits a bounded link and bad or ambiguous snapshots are refused',()=>{
  const entries=model.artists.map((_,id)=>({id,host:100,guest:0}))
  const key=S.pack({...session,entries},true)
  assert.ok(key.length<=980)
  assert.deepEqual(S.unpack(key).entries,entries)
  const corrupt=(i,n)=>{
    const a=Buffer.from(key,'base64url')
    a[i]=n
    return a.toString('base64url')
  }
  for(const k of [undefined,'',key+'=',key.slice(0,-1),'x'.repeat(1000),'<x>',corrupt(0,2),
    corrupt(1,99),corrupt(2,3),corrupt(3,44),corrupt(4,6),corrupt(5,99),corrupt(10,1),
    corrupt(11,240),corrupt(12,101),corrupt(13,255),corrupt(14,0)]){
    assert.equal(S.unpack(k),null)
  }
  assert.throws(()=>S.pack({...session,entries:[entries[0],entries[0]]}),RangeError)
})

test('unavailable scores drop out and ties use competition ranks',()=>{
  const rows=[null,9,9,0].map((host,id)=>({id,host}))
  assert.deepEqual(S.ranked(rows,'host').map(r=>[r.id,r.rank]),[[1,1],[2,1],[3,3]])
  assert.ok(!('rank' in rows[1]))
})

test('without browser storage, guest drafts stay isolated in memory and can be restarted',()=>{
  S.save(settings,saved,ratings)
  const key=S.pack(session)
  S.saveDraft(key,[0,99],true)
  assert.ok(S.wasRevealed(key))
  assert.deepEqual(S.draft(key,2),[0,99])
  assert.deepEqual(S.draft('unrelated',2),[null,null])
  S.saveDraft(key,null)
  assert.equal(S.wasRevealed(key),false)
  assert.deepEqual(S.restore(model).saved,saved)
  assert.match(S.status(),/unavailable/)
  S.save(settings,new Set(),new Map())
  assert.equal(S.restore(model),null)
})
