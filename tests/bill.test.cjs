const test=require('node:test')
const assert=require('node:assert/strict')
const Bill=require('../web/bill')

const artists=Array.from({length:9},(_,id)=>({id,genre:id%4,fee:600+300*(id%5),
  minutes:20+5*(id%3),points:10+id*5,draw:100-9*id}))
const rules={slots:4,duration:130,budget:4000,unique:true,lock:null}
function brute(pool,settings){
  const {slots,duration,budget,unique,lock}=settings
  let best=-1
  for(let mask=0;mask<2**pool.length;mask++){
    const acts=pool.filter((_,i)=>mask&(1<<i))
    if(acts.length>slots||lock!==null&&!acts.some(a=>a.id===lock))continue
    if(unique&&new Set(acts.map(a=>a.genre)).size!==acts.length)continue
    const sum=k=>acts.reduce((n,a)=>n+a[k],0)
    if(sum('fee')>budget||sum('minutes')+10*Math.max(0,acts.length-1)>duration)continue
    best=Math.max(best,sum('points'))
  }
  return best
}

test('time, money, locked headliners and genre rules agree with exhaustive enumeration',()=>{
  for(const lock of [null,0,4,5])for(const unique of [true,false])
    for(const budget of [1000,3200,6000])for(const duration of [40,89,165]){
      const settings={...rules,budget,duration,lock,unique}
      const p=Bill.solve(artists,settings)
      assert.equal(p?.total??-1,brute(artists,settings))
      if(!p)continue
      assert.ok(p.total>=p.simple.total)
      assert.ok(p.cost<=budget&&p.minutes<=duration)
      assert.equal(new Set(p.schedule.map(a=>a.id)).size,p.acts.length)
      if(lock!==null)assert.equal(p.schedule.at(-1).id,lock)
      let end=18*60-10
      for(const a of p.schedule){
        assert.equal(a.at,end+10)
        assert.equal(a.end,a.at+a.minutes)
        end=a.end
      }
      assert.equal(end-18*60,p.minutes)
    }
})

test('a pair of cheaper acts can beat the top score, unless the set change hits curfew',()=>{
  const pool=artists.slice(0,3).map((a,i)=>({...a,fee:i===0?1500:800,minutes:30,points:i===0?90:60}))
  const fit=Bill.solve(pool,{...rules,budget:1600,duration:70})
  assert.equal(fit.total,120)
  assert.equal(fit.simple.total,90)
  assert.equal(Bill.solve(pool,{...rules,budget:1600,duration:69}).total,90)
  assert.equal(Bill.solve(pool,{...rules,lock:17}),null)
  assert.equal(Bill.solve(pool,{...rules,budget:700}).acts.length,0)
})
