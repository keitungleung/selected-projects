const test = require('node:test')
const assert = require('node:assert/strict')
const Tour = require('../web/tour')
const { solve, venues, depot, csv } = Tour
const artist = { name:'Yori Velune', draw:518, market:'Cove' }
const distance = (a,b) => Math.round(Math.hypot(a.x-b.x,a.y-b.y))

// Independently enumerate every calendar combination, then reject illegal tours.
// This oracle never merges prefixes or calls the optimizer's scoring functions.
function brute(rooms, p) {
  const events = rooms.flatMap((r,i)=>r.dates.map(day=>({r,i,day})))
  const valid = []
  function score(chosen) {
    const path = [...chosen].sort((a,b)=>a.day-b.day)
    let last = depot, day = 0, consecutive = 0, km = 0, gross = 0, rent = 0
    const gains = []
    for (const event of path) {
      const r = event.r
      const gap = event.day-day
      const leg = distance(last,r)
      consecutive = gap===1 ? consecutive+1 : 1
      if (gap<1 || consecutive>p.streak || leg>gap*p.drive) return
      const lift = [3,4].includes(event.day%7) ? 115 : 100
      const estimate = artist.draw * r.reach * p.demand * lift * (r.market===artist.market?120:92)
      const sales = p.ticket * Math.min(r.capacity,Math.round(estimate/1e8))
      gains.push(sales-r.rent-950*gap-2*leg,-event.day,-event.i)
      km += leg
      gross += sales
      rent += r.rent
      day = event.day
      last = r
    }
    const home = distance(last,depot)
    km += home
    day += Math.max(1, Math.ceil(home/p.drive))
    if (day <= 12) valid.push({km, gains, profit:gross-rent-2*km-950*day})
  }
  function choose(from, chosen) {
    if (chosen.length===p.shows) return score(chosen)
    for (let i=from; i<events.length; i++) {
      const event = events[i]
      if (event.i !== p.exclude && !chosen.some(c=>c.i===event.i)) choose(i+1,[...chosen,event])
    }
  }
  choose(0,[])
  const best = valid.sort((a,b)=>b.profit-a.profit || a.km-b.km)[0]
  const greedy = valid.sort((a,b)=>{
    for (let i=0; i<a.gains.length; i++) if (a.gains[i]!==b.gains[i]) return b.gains[i]-a.gains[i]
    return 0
  })[0]
  return {count:valid.length, best, greedy}
}

test('exact optimization and greedy choices agree with full enumeration across small calendars',()=>{
  const rooms = venues.slice(0,5)
  for (const drive of [90,160,300]) for (const streak of [1,2]) {
    for (const shows of [2,3,4]) for (const exclude of [-1,0]) {
      const p = {...Tour.defaults, drive, shows, streak, exclude, demand:55, ticket:24}
      const oracle = brute(rooms,p)
      const result = solve(artist,p,rooms)
      assert.equal(result.count,oracle.count)
      for (const plan of ['best','greedy']) {
        assert.equal(result[plan]?.profit,oracle[plan]?.profit)
        assert.equal(result[plan]?.km,oracle[plan]?.km)
      }
    }
  }
})

test('featured tour has five distinct rooms and a material advantage over greedy',()=>{
  const {count,best,greedy} = solve(artist)
  const oracle = brute(venues,Tour.defaults)
  assert.equal(count,oracle.count)
  assert.equal(best.profit,oracle.best.profit)
  assert.equal(greedy.profit,oracle.greedy.profit)
  assert.equal(count,7136)
  assert.equal(best.profit,59036)
  assert.equal(greedy.profit,53980)
  assert.equal(best.km,1347)
  assert.equal(best.tickets,2705)
  assert.equal(best.days.length,10)
  assert.equal(best.breakEven,738)
  assert.deepEqual(best.stops.map(x=>x.day),[1,3,4,7,9])
  assert.deepEqual(best,solve(artist).best)
})

test('every itinerary honors holds, rest, capacity, exclusions, travel and the cash balance',()=>{
  for (const drive of [90,180,240,400]) for (const shows of [3,5,7]) {
    const r = solve(artist,{drive, shows, exclude:2})
    if (!r.count) continue
    assert.ok(r.best.profit>=r.greedy.profit)
    for (const trip of [r.best,r.greedy]) {
      assert.equal(trip.stops.length,shows)
      assert.equal(new Set(trip.stops.map(s=>s.venue)).size,shows)
      let km = 0, prev = depot, run = 0
      for (const h of trip.stops) {
        const place = venues[h.venue]
        assert.notEqual(h.venue,2)
        assert.ok(place.dates.includes(h.day))
        assert.ok(h.tickets<=place.capacity)
        km += distance(prev,place)
        prev = place
      }
      assert.equal(km+distance(prev,depot),trip.km)
      for (const [index,d] of trip.days.entries()) {
        assert.equal(d.day,index+1)
        assert.ok(d.km>=0 && d.km<=drive)
        assert.equal(d.net,d.tickets*30-d.rent-950-d.km*2)
        run = d.kind==='Show' ? run+1 : 0
        assert.ok(run<=2)
      }
      assert.equal(trip.days.at(-1).kind,'Return')
      assert.equal(trip.days.at(-1).city,depot.city)
      assert.ok(trip.days.length<=12)
      for (const [field,total] of [['km','km'],['net','profit'],['gross','gross'],['tickets','tickets']])
        assert.equal(trip.days.reduce((sum,d)=>sum+d[field],0),trip[total])
    }
  }
})

test('an open show date fails if the last drive cannot finish before the deadline',()=>{
  const room = {...venues[0], x:depot.x+200, y:depot.y, dates:[11]}
  const p = {drive:100,shows:1}
  assert.equal(solve(artist,p,[room]).count,0)
  const closed = solve(artist,p,[{...room,dates:[10]}]).best
  assert.equal(closed.days.length,12)
  assert.equal(closed.km,400)
  assert.equal(closed.van,800)
  assert.equal(closed.crew,11400)
  assert.equal(solve(artist,{...p,shows:2},[{...room,dates:[3,7]}]).count,0)
})

test('low attendance can make every legal tour unprofitable without making it infeasible',()=>{
  const weak = solve(artist,{demand:10})
  assert.equal(weak.count,solve(artist).count)
  assert.ok(weak.best.profit<0)
  assert.ok(weak.best.tickets<weak.best.breakEven)
  const impossible = solve(artist,{shows:7,streak:1})
  assert.equal(impossible.count,0)
  assert.equal(impossible.best,null)
  assert.equal(impossible.greedy,null)
  assert.throws(()=>csv(artist,impossible),RangeError)
})

test('demand responds to market and date, stays capped and holds steady as price changes',()=>{
  const room = {...venues[0], market:'Cove', reach:100, capacity:680, dates:[1,3]}
  const home = solve(artist,{shows:1},[room]).calendar
  assert.equal(home[0].tickets,622)
  assert.equal(home[1].tickets,680)
  const away = solve({...artist,market:'Dune'},{shows:1,ticket:50},[room]).calendar
  assert.equal(away[0].tickets,477)
  assert.equal(away[0].gross,477*50)
  assert.deepEqual(solve(artist,{shows:1,ticket:45},[room]).calendar.map(h=>h.tickets),[622,680])
})

test('CSV reconciles every day in either plan and escapes artist names',()=>{
  const result = solve(artist)
  for (const plan of ['greedy','best']) {
    const [header,...lines] = csv(artist,result,plan).trim().split('\r\n')
    assert.match(header,/ticket_usd,gross_usd/)
    assert.equal(lines.length,result[plan].days.length)
    assert.match(lines.at(-1),/Return,Tallow Yard/)
    assert.equal(lines.reduce((n,line)=>n+Number(line.split(',').at(-1)),0),result[plan].profit)
  }
  assert.ok(csv({...artist,name:'A, "B"'},result).includes('"A, ""B"""'))
})

test('reject invalid rules and repeated date entries before counting routes',()=>{
  for (const bad of [{drive:0},{demand:-5},{streak:1.5},{ticket:NaN},{exclude:58},{shows:0}])
    assert.throws(()=>solve(artist,bad),RangeError)
  assert.throws(()=>solve(artist,{},[{...venues[0],dates:[3,3]}]),RangeError)
  assert.throws(()=>solve({...artist,market:'unknown'}),RangeError)
})
