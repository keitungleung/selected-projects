const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { allocate, bid, rank, bytes, compile } = require('../web/engine')
const document = readFileSync(join(__dirname,'../index.html'),'utf8')
const data = JSON.parse(document.match(/id="dataset">([^<]+)<\/script>/)[1])
const policy = { audience:'public', topic:'all', budget:360, revoke:'none' }
const note = (id, text, weight=3, access='public', revision=1) =>
  ({ id, revision, area:'ledger', access, weight, text })

test('the three-way allocation reconciles every visible delivery to the cent', () => {
  for (const stage of data.ledger.events) {
    let total = 0
    for (const raw of stage.rows) {
      const row = Object.fromEntries(stage.fields.map((k,i) => [k,raw[i]]))
      if (row.reason) {
        assert.equal(row.payable,null)
        continue
      }
      const parts = allocate(row.payable,data.catalog[row.recording].shares)
      const sum = parts.reduce((a,b) => a+b,0)
      assert.equal(sum,row.payable)
      total += sum
    }
    assert.equal(total,stage.cents)
  }
})
test('reversals, equal fractions and unsafe inputs', () => {
  assert.deepEqual(allocate(-3,[5000,5000]),[-2,-1])
  assert.deepEqual(allocate(-1,[5000,5000]),[-1,0])
  assert.throws(()=>allocate(3,[5000,5001]))
  assert.throws(()=>allocate(3.1,[10000]))
  assert.throws(()=>allocate(Number.MAX_SAFE_INTEGER,[10000]))
})
test('raising costs changes the bid and never changes the appraisal', () => {
  const lot = Object.freeze(data.resale.cases[0])
  const costs = { repairs:3600, freight:2250, reserve:15, conservative:0 }
  const initial = bid(lot,costs)
  assert.equal(initial.cap,40094)
  assert.ok(initial.room>0)
  const high = bid(lot,{...costs,repairs:15000})
  assert.equal(high.room,initial.room-11400)
  assert.ok(high.room<0)
  assert.equal(high.basis,initial.basis)
  assert.ok(bid(lot,{...costs,conservative:1}).cap < initial.cap)
  assert.equal(bid(lot,{...costs,repairs:90000}).cap,0)
  assert.equal(bid(data.resale.cases[3],costs),null)
  assert.throws(()=>bid(lot,{...costs,reserve:-1}))
})
test('browser ranks reproduce the Python confusion matrices at every threshold', () => {
  const { frames, results, thresholds } = data.signals
  for (const mode of ['raw','adjusted']) {
    thresholds.forEach((threshold,i)=>{
      const tally = {tp:0,fp:0,fn:0,tn:0}
      for (const frame of frames) {
        const list = rank(frame,mode,threshold)
        assert.ok(list.every((r,j) => !j || list[j-1].score >= r.score))
        for (const item of list) {
          if (item.label === null) continue
          tally[item.alert ? item.label?'tp':'fp' : item.label?'fn':'tn']++
        }
      }
      for (const [name,value] of Object.entries(tally)) assert.equal(value,results[mode][i][name])
    })
  }
})
test('withdrawing or restricting the newest revision cannot revive an older one', () => {
  const old = note('A01','Earlier delivery')
  for (const access of ['withdrawn','review','unknown']) {
    const next = note('A01','Later delivery',3,access,2)
    for (const order of [[old,next],[next,old]]) {
      const result = compile(order,policy)
      assert.equal(result.used,0)
      assert.equal(result.text,'')
      assert.doesNotMatch(JSON.stringify(result.audit),/delivery/)
    }
  }
  assert.throws(()=>compile([old,old],policy))
  assert.throws(()=>compile([old],{...policy,audience:'unknown'}))
})
test('simulated permissions and a user withdrawal change the selected brief', () => {
  const notes = [note('A01','One'),note('B01','Two',4,'review')]
  assert.deepEqual(compile(notes,policy).ids,['A01'])
  assert.deepEqual(compile(notes,{...policy,audience:'review'}).ids,['A01','B01'])
  assert.equal(compile(notes,{...policy,revoke:'A01'}).text,'')
  assert.equal(compile(notes,{...policy,topic:'signals'}).text,'')
})
test('UTF-8 budget includes the citation and newline', () => {
  const claim = note('A01','Δ × 4')
  const line = '[A01 r1] Δ × 4\n'
  assert.ok(bytes(line)>line.length)
  assert.equal(compile([claim],{...policy,budget:bytes(line)-1}).text,'')
  assert.equal(compile([claim],{...policy,budget:bytes(line)}).text,line)
  assert.throws(()=> compile([claim],{...policy,budget:-1}))
})
test('dynamic programming matches exhaustive subset search, including non-greedy cases', () => {
  const notes = [note('A01','x'.repeat(12),9),note('A02','abc',6),note('A03','yz',5),
    note('B01','Δ'.repeat(13),10),note('B02','short',4)]
  const subsets = Array.from({length:2**notes.length},(_,mask)=>{
    const list = notes.filter((_,i)=>mask & (1<<i))
    return {score:list.reduce((n,x)=>n+x.weight,0),
      size:list.reduce((n,x)=> n+Buffer.byteLength(`[${x.id} r1] ${x.text}\n`),0)}
  })
  for (let budget=0; budget<130; budget++) {
    const best = subsets.filter(r=>r.size<=budget).sort((a,b)=>b.score-a.score || a.size-b.size)[0]
    const result = compile(notes,{...policy,budget})
    assert.equal(result.weight,best.score)
    assert.equal(result.used,best.size)
    assert.equal(bytes(result.text),best.size)
  }
})
test('input order and audience changes cannot bypass withdrawals', () => {
  for (const audience of ['public','review']) for (const topic of ['all','ledger','resale','signals']) {
    const p = {...policy,audience,topic,budget:1200,revoke:'M01'}
    const result = compile(data.notes,p)
    assert.deepEqual(result,compile([...data.notes].reverse(),p))
    assert.doesNotMatch(result.text,/M01|R06|R01 r1/)
    assert.ok(result.used<=p.budget)
  }
})
