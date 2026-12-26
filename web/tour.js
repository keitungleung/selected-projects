// A day is one unit of driving capacity. Each hold is a distinct show opportunity.
const Tour = (() => {
  const depot = { city:'Tallow Yard', x:227, y:273 }
  const venues = [
    {city:'Firrack',  room:'Pulley Hall', market:'Dune', x:89,  y:226, capacity:410, rent:1300, reach:91,  dates:[1,4,6,10]},
    {city:'Vessmar',  room:'Flint Loft',  market:'Lune', x:65,  y:106, capacity:265, rent:975,  reach:83,  dates:[2,6,9,11]},
    {city:'Dunvane',  room:'Foil Rooms',  market:'Reef', x:192, y:60,  capacity:540, rent:1970, reach:113, dates:[2,5,7,10]},
    {city:'Rillory',  room:'Cinder Hall', market:'Cove', x:293, y:134, capacity:330, rent:1140, reach:99,  dates:[1,3,7,9]},
    {city:'Keskive',  room:'Chalk Loft',  market:'Dune', x:383, y:56,  capacity:780, rent:2860, reach:124, dates:[3,5,8]},
    {city:'Velkyn',   room:'Kite Shed',   market:'Lune', x:468, y:167, capacity:650, rent:2100, reach:112, dates:[4,6,8,10]},
    {city:'Lurrow',   room:'Coil Mill',   market:'Cove', x:179, y:166, capacity:290, rent:920,  reach:84,  dates:[1,3,8,11]},
    {city:'Iskfell',  room:'Rivet Yard',  market:'Reef', x:378, y:261, capacity:470, rent:1690, reach:97,  dates:[2,5,9,11]}
  ]
  const rule = { days:12, crew:950, perKm:2 }
  const defaults = {shows:5, streak:2, drive:240, demand:100, ticket:30, exclude:-1}
  const distance = (a,b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y))
  const date = day => '2027-09-' + String(day).padStart(2,'0')
  const weekend = day => [3,4,10,11].includes(day) // Friday and Saturday

  function validate(artist, policy, rooms) {
    const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
    if (!integer(artist.draw,0,100000) || !['Dune','Lune','Cove','Reef'].includes(artist.market))
      throw new RangeError('Invalid artist demand or market')
    if (!integer(policy.shows,1,11) || !integer(policy.streak,1,11) ||
        !integer(policy.drive,1,1000) || !integer(policy.demand,0,200) ||
        !integer(policy.ticket,1,1000) || !integer(policy.exclude,-1,rooms.length-1))
      throw new RangeError('Invalid booking rule')
    if (rooms.length > 10 || rooms.some(r =>
      !integer(r.x,0,10000) || !integer(r.y,0,10000) || !integer(r.capacity,1,100000) ||
      !integer(r.rent,0,1000000) || !integer(r.reach,1,300) ||
      !['Dune','Lune','Cove','Reef'].includes(r.market) ||
      !Array.isArray(r.dates) || r.dates.some(d=>!integer(d,1,rule.days-1)) ||
      new Set(r.dates).size !== r.dates.length))
      throw new RangeError('Invalid venue calendar')
  }

  function holds(artist, p, rooms) {
    return rooms.flatMap((r, venue) => r.dates.map(day => {
      // Multiply integer percentages before dividing so half tickets round consistently.
      const scaled = artist.draw * p.demand * r.reach *
        (r.market === artist.market ? 120 : 92) * (weekend(day) ? 115 : 100)
      const tickets = Math.min(r.capacity, Math.round(scaled/1e8))
      return {venue, day, tickets, gross:tickets*p.ticket, rent:r.rent}
    })).sort((a,b)=>a.day-b.day || a.venue-b.venue)
  }

  // A suffix depends on the last hold, used venues and current streak only.
  // The final return has a cost and a deadline even after all shows are booked.
  function solve(artist, options={}, rooms=venues) {
    const p = {...defaults, ...options}
    validate(artist,p,rooms)
    const calendar = holds(artist,p,rooms)
    const points = [...rooms, depot]
    const km = points.map(a=>points.map(b=>distance(a,b)))
    const start = {day:0, venue:rooms.length}
    const memo = new Map()

    function visit(last, used, run, remaining) {
      const key = [last.day, last.venue, used, run].join('/')
      if (memo.has(key)) return memo.get(key)
      const result = {count:0, best:null, greedy:null}
      memo.set(key,result)
      if (!remaining) {
        const leg = km[last.venue][start.venue]
        const days = Math.max(1,Math.ceil(leg/p.drive))
        if (last.day + days <= rule.days) {
          const home = {day:last.day + days, venue:start.venue, rent:0, gross:0, tickets:0}
          result.count = 1
          result.best = result.greedy = {hold:home, next:null, leg, km:leg,
            profit:-leg*rule.perKm - days*rule.crew}
        }
        return result
      }
      let greedyGain = -Infinity
      for (const hold of calendar) {
        if (hold.day > rule.days - remaining) break
        if (hold.day <= last.day || hold.venue === p.exclude || (used & (1 << hold.venue))) continue
        const days = hold.day - last.day
        const streak = days === 1 ? run + 1 : 1
        const leg = km[last.venue][hold.venue]
        if (streak > p.streak || leg > p.drive * days) continue
        const suffix = visit(hold,used | (1 << hold.venue),streak,remaining-1)
        if (!suffix.count) continue
        result.count += suffix.count
        const gain = hold.gross - hold.rent - leg*rule.perKm - days*rule.crew
        const append = tail => ({hold, leg, next:tail, km:leg+tail.km, profit:gain+tail.profit})
        const candidate = append(suffix.best)
        if (!result.best || candidate.profit > result.best.profit ||
            (candidate.profit === result.best.profit && candidate.km < result.best.km))
          result.best = candidate
        // Same legal completions for both methods. Only the exact method values later gains.
        if (gain > greedyGain) {
          greedyGain = gain
          result.greedy = append(suffix.greedy)
        }
      }
      return result
    }

    const answer = visit(start,0,0,p.shows)
    return {count:answer.count, states:memo.size, calendar, policy:p,
      best:itinerary(answer.best,p,points), greedy:itinerary(answer.greedy,p,points)}
  }

  function itinerary(path, p, points) {
    if (!path) return null
    const stops = [], days = []
    let tickets = 0, capacity = 0, rent = 0
    for (let node=path; node; node=node.next) {
      const h = node.hold, place = points[h.venue]
      if (node.next) {
        stops.push({...h, km:node.leg})
        tickets += h.tickets
        capacity += place.capacity
        rent += h.rent
      }
      let left = node.leg
      for (let day=days.length+1; day<=h.day; day++) {
        const km = Math.min(left,p.drive)
        left -= km
        const show = day === h.day && node.next !== null
        const kind = show ? 'Show' : day === h.day ? 'Return' : km ? 'Travel' : 'Off'
        const hire = show ? h.rent : 0, gross = show ? h.gross : 0
        const van = km*rule.perKm
        days.push({day, kind, city:place.city, room:show ? place.room : '', km,
          tickets:show ? h.tickets : 0, capacity:show ? place.capacity : 0,
          gross, rent:hire, crew:rule.crew, van, net:gross-hire-van-rule.crew})
      }
    }
    const gross = tickets*p.ticket, crew = days.length*rule.crew, van = path.km*rule.perKm
    return {days, stops, tickets, capacity, gross, rent, crew, van, km:path.km,
      profit:path.profit, breakEven:Math.ceil((rent+crew+van)/p.ticket)}
  }

  function csv(artist, result, plan='best') {
    const trip = result[plan]
    if (!trip || !['best','greedy'].includes(plan)) throw new RangeError('Select a feasible tour')
    const rows = [
      ['artist','plan','date','activity','destination','room','km','sold','capacity',
        'ticket_usd','gross_usd','rent_usd','crew_usd','van_usd','net_usd'],
      ...trip.days.map(d=>[artist.name, plan, date(d.day), d.kind, d.city, d.room, d.km,
        d.tickets, d.capacity, result.policy.ticket, d.gross, d.rent, d.crew, d.van, d.net])
    ]
    const cell = x => typeof x === 'string' && /[",\n\r]/.test(x) ? '"' + x.replaceAll('"','""') + '"' : x
    return rows.map(row=>row.map(cell).join(',')).join('\r\n') + '\r\n'
  }

  // Browser view. The solver and exporter above have no DOM or dataset dependency.
  let timer, day=0, playing=false
  function stop(){clearInterval(timer);playing=false}
  let state
  function focus(id) {
    stop();day=0
    if (!data.scout.artists[id]) throw new RangeError('Unknown artist')
    state = {...defaults, artist:id, plan:'best', sheet:'days'}
  }
  function reset() { focus(data.scout.featured) }
  function set(k,v) {
    stop()
    if(k==='day'){day=Number(v);return}
    day=0
    if (!state) reset()
    state[k] = k === 'plan' || k === 'sheet' ? v : Number(v)
  }

  function routeMap(trip, excluded) {
    const stops = trip ? trip.stops.map(h=>venues[h.venue]) : []
    const route = [depot,...stops,depot]
    const label = stops.length ? route.map(r=>r.city).join(' to ') : 'No feasible loop'
    const legs = stops.length ? route.slice(1).map((b,i)=>{
      const a = route[i]
      const d = `M${a.x} ${a.y} L${b.x} ${b.y}`
      return `<path d="${d}" stroke="#fffef5" stroke-width="7"/>
        <path d="${d}" stroke="#145848" stroke-width="3.7" ${b===depot?'stroke-dasharray="6 5"':''}/>`
    }).join('') : ''
    const progress=trip?trip.days.slice(0,day):[]
    let index=0, point=depot, traveled=0
    for(const d of progress){
      const a=route[index], b=route[index+1]
      traveled+=d.km
      const km=trip.stops[index]?.km??(trip.km-trip.stops.reduce((n,t)=>n+t.km,0))
      const t=km?Math.min(1,traveled/km):1
      point={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
      if(d.kind==='Show'){index++;traveled=0}
    }
    const labels = venues.map((r,i)=>{
      const n = stops.indexOf(r) + 1
      return `<g transform="translate(${r.x} ${r.y})"><title>${r.city} · ${r.room} · ${r.capacity} seats</title>
        <circle r="${n?14:7}" fill="${n?'#a93821':'#fffef7'}" stroke="${n?'#fffef7':'#63776c'}" stroke-width="2"/>
        ${i===excluded?'<path d="M-6 -6 6 6M-6 6 6 -6" stroke="#a93821" stroke-width="3"/>':''}
        ${n?`<text y="5.4" font-size="16" font-weight="700" fill="white">${n}</text>`:''}
        <text y="${[1,2,3,4].includes(i)?-22:32}" class="tour-place">${r.city}</text></g>`
    }).join('')
    return `<svg class="tour-map" viewBox="0 0 540 332" text-anchor="middle" role="img"
      aria-label="Fictional tour map. ${label}">
      <rect width="540" height="332" fill="#eef0df"/>
      <g fill="none" stroke="#dadeca" stroke-width="1.2">
        ${Array.from({length:7},(_,i)=>`<path transform="translate(0 ${i*10})"
          d="M-10 88Q136 80 104 -60M150 -38Q231 56 275 1T401 -38
          M-15 152C41 149 58 208 139 151S222 181 188 217S156 310 193 345
          M431 49Q253 23 345 175T485 159M350 350Q239 216 315 171"/>`).join('')}
      </g>
      <g fill="#c3dfdc" stroke="#9ebfbb" stroke-width="1">
        <path d="M-3 242Q22 246 35 264T90 279Q117 277 127 300T181 336H-3Z
        M435 -5C416 35 484 15 471 61S535 84 546 146V-5Z
        M546 203Q500 188 482 228T451 262C473 288 421 307 439 340H546Z"/>
        <path d="M495 258q14 -19 19 -4t-19 4M54 304q-8 -14 20 -6t-20 6"/>
      </g>
      <g fill="#344e45" font-size="13" font-weight="600">
        <text x="505" y="28">N</text><path d="M505 33 498 55 505 50 512 55Z"/>
        <path d="M18 309v6h100v-6" stroke="#344e45" stroke-width="2" fill="none"/>
        <text x="68" y="305">100 km</text>
      </g>
      <g fill="none" stroke-linejoin="round">${legs}</g>
      ${labels}
      <g transform="translate(${depot.x} ${depot.y})">
        <rect x="-13" y="-13" width="26" height="26" rx="4" stroke="white" stroke-width="2" fill="#163e34"/>
        <path fill="white" d="M-8 0 0 -7 8 0h-2v7h-4v-6h-4v6h-4v-7Z"/>
        <text y="32" class="tour-place">${depot.city}</text>
      </g>
      ${stops.length?`<circle id="van" cx="${point.x}" cy="${point.y}" r="9" fill="#ffad26" stroke="#1a2519" stroke-width="3"/>`:''}
      </svg>
      ${trip?`<div class="trip-day"><div class="between"><b>${day?`Day ${day} · ${progress.at(-1).kind} · ${progress.at(-1).city}`:'Ready at '+depot.city}</b>
        <button class="secondary" data-action="play-tour">${playing?'Pause':day===trip.days.length?'Replay tour':'Play tour'}</button></div>
        <div class="itinerary-steps">${trip.days.map(d=>`<button data-control="day" aria-pressed="${day===d.day}" value="${d.day}" title="${d.city} · ${d.kind}">${d.day}</button>`).join('')}</div>
        <small>${progress.reduce((n,d)=>n+d.km,0)} km traveled · ${num(progress.reduce((n,d)=>n+d.tickets,0))} tickets · ${money(progress.reduce((n,d)=>n+d.net,0))} net so far</small></div>`:''}`
  }

  function metrics(r,trip) {
    if (!trip) return metric('Booking status','No route','No legal return by Sep 12') +
      metric('Required shows',state.shows,'One date per venue') +
      metric('Daily driving limit',state.drive+' km','Includes the trip home')
    return metric('Projected profit',money(trip.profit),
      trip.profit < 0 ? 'Projected loss · review plan' : `${money(trip.gross)} at the door`) +
      metric('Paid tickets',num(trip.tickets),`${percent(trip.tickets/trip.capacity)} of ${num(trip.capacity)} seats`) +
      metric('Round trip',num(trip.km)+' km',`${trip.days.length} days · ${num(r.count)} feasible routes`)
  }

  function compare(r,trip) {
    if (!trip) {
      const possible = rule.days - 1 - Math.floor((rule.days - 1)/(state.streak+1))
      const why = state.shows > possible
        ? `At most ${possible} shows fit before the return day with this rest rule. Allow more consecutive shows or book fewer dates.`
        : 'No sequence meets the room dates, driving limit and return deadline. Increase daily distance or request fewer shows.'
      return `<h3>No route fits</h3><p class="hint">${why}</p>`
    }
    const gap = r.best.profit - r.greedy.profit
    return `<div class="between tour-compare">
      <b>Best ${money(r.best.profit)} · Greedy ${money(r.greedy.profit)}</b>
      ${tag(gap ? `${money(gap)} gain` : 'Equal profit',gap?'good':'')}</div>
      <p class="hint">The greedy planner takes the highest immediate gain that leaves a way home with all ${state.shows} shows. The dashed leg returns to Tallow Yard.</p>`
  }

  function daily(trip) {
    const row = d => `<tr><td>Sep ${d.day}</td><td>${d.city}</td><td>${d.room || tag(d.kind)}</td>
      <td>${d.km} km</td><td>${d.capacity ? `${d.tickets} / ${d.capacity}` : '·'}</td>
      <td>${money(d.gross)}</td><td>${money(d.rent+d.crew+d.van)}</td><td><b>${money(d.net)}</b></td></tr>`
    return `<p class="hint">Start at Tallow Yard on Sep 1. Travel rows show the next destination. A day without a show resets the streak, even on the road.</p>
      ${table(['Date','Destination','Room','Drive','Sold / cap','Box office','Costs','Net'],trip.days.map(row),'Daily tour itinerary')}
      <div class="audit-grid">
        <div>Room hire <b>${money(trip.rent)}</b></div>
        <div>Crew · ${money(rule.crew)}/day <b>${money(trip.crew)}</b></div>
        <div>Van · ${money(rule.perKm)}/km <b>${money(trip.van)}</b></div>
        <div>Total costs <b>${money(trip.gross-trip.profit)}</b></div>
      </div><p>At ${money(state.ticket)} per ticket, this route needs <b>${num(trip.breakEven)} paid admissions</b> to break even.
      ${trip.breakEven>trip.capacity?'Even a sellout would leave a loss.':trip.profit<0?`The projection falls short by ${num(trip.breakEven-trip.tickets)} tickets.`:''}</p>`
  }

  function availability(trip) {
    const rows = venues.map((v,i)=>{
      const chosen = trip?.stops.find(h=>h.venue===i)
      const booked = chosen ? tag('Sep '+chosen.day,'good') : i===state.exclude ? tag('Excluded','warn') : 'Open'
      return `<tr><td>${v.city}</td><td>${v.room}</td><td>${v.market}</td><td>${v.reach}%</td><td>${v.capacity}</td>
        <td>${money(v.rent)}</td><td>${v.dates.join(', ')}</td><td>${booked}</td></tr>`
    })
    return `<p class="hint">Book each room once. Reach scales the artist’s draw before market and weekend adjustments. Remove a room in Routing rules to test a lost hold.</p>
      ${table(['City','Room','Market','Reach','Seats','Rent','Sep dates','Plan'],rows,'September venue holds')}`
  }

  function sheet(trip) {
    return `<div class="between"><h2>September 2027</h2>
      ${trip?segments('sheet',[['days','Itinerary'],['rooms','Venue dates']],state.sheet,'Booking details'):tag('Venue dates')}
      ${trip?`<button data-action="tour-csv" class="primary">${icon('download')} Itinerary CSV</button>`:''}</div>
      ${trip && state.sheet==='days' ? daily(trip) : availability(trip)}`
  }

  function render() {
    if (!state) reset()
    const artists = data.scout.artists
    const artist = artists[state.artist]
    const result = solve(artist,state), trip = result[state.plan]
    const choices = artists.map((a,i)=>[i,`${escapeHTML(a.name)} · ${escapeHTML(a.market)} · ${num(a.draw)}`])
    return `<section id="routing" tabindex="-1">
      <div class="toolbar tour-toolbar">
        ${select('artist','Artist · market · typical draw',choices,state.artist)}
        <div class="eyebrow">Sep 1–12, 2027 &nbsp; / &nbsp; 8 rooms</div></div>
      <div class="metrics" data-live="tour-metrics" aria-live="polite">${metrics(result,trip)}</div>
      <div class="twins balance">
        <section class="panel tour-rules"><h2>Routing rules</h2>
          <div class="tour-required">Required shows</div>
          ${segments('shows',[3,4,5,6,7].map(n=>[n,n]),state.shows,'Required shows')}
          ${select('streak','Consecutive show limit',[[1,'One night'],[2,'Two nights'],[3,'Three nights']],state.streak)}
          ${select('exclude','Remove a room',[[-1,'Keep all venues'],...venues.map((v,i)=>[i,v.room+' · '+v.city])],state.exclude)}
          ${slider('drive','Daily drive limit',state.drive,80,400,10,n=>n+' km')}
          ${slider('demand','Expected demand',state.demand,10,150,5,n=>n+'%')}
          ${slider('ticket','Ticket price',state.ticket,20,50,1,money)}
          <p class="hint">Demand varies by room, market and date. Changing price holds attendance fixed.</p>
        </section>
        <section class="panel"><div class="between"><h2>Route map</h2>
          ${segments('plan',[['best','Best route'],['greedy','Greedy']],state.plan,'Planner')}</div>
          <div data-live="tour-map">${routeMap(trip,state.exclude)}${compare(result,trip)}</div>
        </section>
      </div>
      <section class="panel" id="itinerary" data-live="tour-days">${sheet(trip)}</section>
    </section>`
  }

  function method() {
    return `<h3>Find the best closed tour</h3>
      <p>Choose exactly the requested shows across 31 holds at eight venues. Start on September 1, play each room at most once and return by September 12. The crew can drive on a show day. A day without a show resets the run of consecutive nights.</p>
      <p>Dynamic programming reuses the best continuation for each last booking, set of used rooms and current streak. The greedy comparison picks the next show by immediate margin while checking that a full loop remains possible.</p>
      <h3>Test the economics</h3>
      <p>The artist’s draw scales with room demand, a 20% home market lift or 8% away discount, and a 15% lift on Fridays and Saturdays. Cap paid tickets at room capacity. Subtract rent, $950 per day and $2 per kilometer, including the return.</p>
      <p>Dates, rooms and distances are fictional. The model uses straight lines and assumes fixed attendance at every ticket price. It excludes taxes, commissions and production overruns.</p>
      <code>web/tour.js</code>`
  }

  function action(name) {
    if(name==='play-tour'){
      if(playing){stop();paint();return}
      const max=solve(data.scout.artists[state.artist],state)[state.plan].days.length
      if(day===max)day=0
      playing=true
      paint()
      timer=setInterval(()=>{day++;if(day>=max)stop();paint()},950)
      return
    }
    if (name !== 'tour-csv') return
    const artist = data.scout.artists[state.artist]
    download(`tour-2027-09-${state.plan}.csv`,csv(artist,solve(artist,state),state.plan),'text/csv')
  }

  return {stop, solve, csv, depot, venues, rule, defaults, render, method, reset, set, focus, action}
})()
if (typeof module !== 'undefined') module.exports = Tour
