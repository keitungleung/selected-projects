const {test}=require('node:test')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8')
const model=JSON.parse(html.match(/id="dataset">([^<]+)<\/script>/)[1]).scout
const Learning=require('../web/learning')
const Music=require('../web/music')
const Shortlist=require('../web/shortlist')
const run=Learning.fit(model,36)
const rows=Music.scout(model.frames[3],model.weights.Balanced)
const eligible=r=>model.eligible.includes(r.status)&&r.score!==null
const saved=new Set(Shortlist.sample(rows,eligible,run))
const board=extra=>Shortlist.compare({week:36,rows,saved,eligible,method:'blend',run,...extra})

test('the comparison includes every pick across pages and joins original predictions by ID',()=>{
  const list=new Set(rows.filter(eligible).map(r=>r.artist))
  for(const method of ['net','peers','blend']){
    const {mine,ai,missing}=board({method,saved:list,run:{rows:[...run.rows].reverse()}})
    assert.equal(mine.length,116)
    assert.equal(missing.length,0)
    assert.deepEqual(new Set(ai.map(r=>r.id)),list)
    for(const r of mine){
      assert.equal(r.p,run.rows.find(f=>f.artist===r.id)[method])
      assert.equal(r.priority,r.row.score)
      assert.equal(r.shift,r.mine-r.ai)
    }
    assert.ok(ai.every((r,i)=>!i||r.p<=ai[i-1].p))
  }
})

test('a manual zero changes priority alone, preserves the model and can be removed',()=>{
  const original=board()
  const id=15
  const ratings=new Map([[id,0]])
  const manual=board({ratings})
  assert.equal(saved.size,10)
  assert.equal(original.mine[0].id,id)
  assert.equal(original.mine[0].priority,79)
  assert.equal(original.mine[0].shift,-9)
  assert.equal(manual.mine.at(-1).priority,0)
  assert.equal(manual.mine.at(-1).id,id)
  assert.equal(manual.mine.at(-1).shift,0)
  assert.deepEqual(original.ai.map(r=>[r.id,r.p]),manual.ai.map(r=>[r.id,r.p]))
  ratings.delete(id)
  assert.deepEqual(original,board({ratings}))
  assert.throws(()=>board({ratings:new Map([[id,101]])}),/Invalid priority/)
})

test('equal priorities and equal probabilities share rank with a deterministic ID order',()=>{
  const rows=[8,2,5].map(id=>({artist:id,score:id===8?55:80,status:'Self-released'}))
  const run={rows:rows.map(r=>({week:36,artist:r.artist,blend:r.artist===5?0:1}))}
  const {mine,ai}=board({rows,run,saved:new Set([2,5,8])})
  assert.deepEqual(mine.map(r=>[r.id,r.mine]),[[2,1],[5,1],[8,3]])
  assert.deepEqual(ai.map(r=>[r.id,r.ai]),[[2,1],[8,1],[5,3]])
  assert.equal(ai.at(-1).p,0)
})

test('an unavailable week, label change and incomplete profile cannot borrow predictions',()=>{
  const first=board({week:12,rows:Music.scout(model.frames[0],model.weights.Balanced),run:null})
  assert.equal(first.missing.length,saved.size)
  assert.equal(first.ai.length,0)
  const earlier=board({week:20,rows:Music.scout(model.frames[1],model.weights.Balanced),run:Learning.fit(model,20)})
  const hold=earlier.all.find(r=>r.id===15)
  assert.deepEqual([hold.valid,hold.reason,hold.p,hold.mine,hold.ai],[false,'Major recording deal',null,null,null])
  const missing=board({rows:rows.map(r=>r.artist===15?{...r,score:null}:r)}).missing
  assert.equal(missing[0].p,null)
  assert.throws(()=>board({week:20}),/Misaligned/)
  assert.throws(()=>board({run:{rows:[...run.rows,run.rows[0]]}}),/Misaligned/)
  assert.throws(()=>board({method:'hit'}),/Unknown/)
})

test('future outcomes affect replay alone, unknown follow-up never counts as a miss',()=>{
  const unknown=rows.map(r=>({...r,hit:null}))
  assert.deepEqual(Shortlist.sample(unknown,eligible,run),[...saved])
  const replay=Shortlist.replay(board({rows:unknown}))
  const observed=Shortlist.replay(board())
  assert.deepEqual(replay.ai.picks.map(r=>r.id),observed.ai.picks.map(r=>r.id))
  assert.deepEqual(replay.mine.picks.map(r=>r.id),observed.mine.picks.map(r=>r.id))
  assert.equal(replay.ai.observed,0)
  assert.equal(replay.mine.observed,0)
  assert.equal(observed.k,3)
  assert.equal(Shortlist.replay(board({saved:new Set([15])})).k,1)
  assert.equal(Shortlist.replay(board({saved:new Set()})).k,0)
})
