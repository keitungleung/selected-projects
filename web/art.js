// Original vector plates. Every line is drawn locally, including the record grooves.
const Art = (() => {
  const repeat = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join('')
  const black = '#141512', paper = '#fff8df'
  const path = (d, color, width = 1, fill = 'none', extra = '') =>
    `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}" ${extra}/>`
  const circle = (x, y, r, fill, stroke = 'none', width = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
  const plus = (x, y) => path(`M${x-6} ${y}h12m-6 -6v12`, black, 1.3)
  const line = points => 'M' + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')

  function vinyl() {
    const grooves = repeat(94, i => circle(0, 0, 79 + 1.93 * i, 'none',
      i % 19 === 0 ? '#928268' : i % 2 ? '#60584c' : '#443b32', i % 19 === 0 ? 1.4 : .6))
    return `<defs>
      <linearGradient id="gloss" x1="0" y1=".4" x2="1" y2=".6">
        <stop stop-color="#ffe9d4" stop-opacity="0"/><stop offset=".5" stop-color="#ffe7b2" stop-opacity=".68"/>
        <stop offset="1" stop-color="#ffe4bd" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <g transform="translate(341 203)">
      ${circle(4, 8, 269, '#63241866')}
      ${circle(0, 0, 269, black)}
      ${grooves}
      ${repeat(2, i => `<g transform="rotate(${i*180 - 62})">
        <path d="M0 0L-90 -247 A263 263 0 0 1 90 -247Z" fill="url(#gloss)" opacity=".35"/>
      </g>`)}
      ${circle(0,0,76,'#ff5935')}
      ${circle(0,0,71,'none',black)}
      <g class="spin" transform="rotate(-23)">
        ${repeat(10,i=>path(`M${-25+i*5} -52v24`,black, i%2?1.5:3))}
        ${path('M-51 10h102 M-46 15h92', black,1.2)}
        ${path('M-20 32h40 M-14 38h28 M-18 44h36',black,2.5)}
      </g>
      ${circle(0,0,12,black)}${circle(0,0,5,paper)}
    </g>
    <g transform="translate(610 19) rotate(24)">
      ${path('M5 -68V125Q5 150 -19 171L-51 203','#160e0955',21)}
      ${path('M0 -68V125Q0 150 -25 171L-57 203',black,16)}
      ${path('M0 -68V125Q0 150 -25 171L-57 203',paper,10)}
      ${circle(0,0,32,black)}${circle(0,0,22,paper)}${circle(0,0,13,black)}
      ${circle(0,0,3,paper)}
      <g transform="translate(-49 195) rotate(45)">
        <rect x="-16" y="-24" width="32" height="62" rx="3" fill="${paper}" stroke="${black}" stroke-width="3"/>
        ${path('M-11 30h22 M-11 24h22 M-11 18h22',black,2)}
        ${circle(0,-10,5,black)}
      </g>
    </g>`
  }

  function terrain() {
    const blue = '#102151'
    function project(x, y) {
      const peak = (a, b, w) => Math.exp(-((x-a)**2 + (y-b)**2)/w)
      const z = 178*peak(.51,.45,.052) + 83*peak(.78,.68,.018) + 78*peak(.2,.68,.03)
        + 41*peak(.84,.22,.025) + 8*Math.cos(17*x+2*y)*Math.sin(11*y+4*x)
      return [363 + 459*x - 455*y, 107 + 136*x + 121*y - z]
    }
    let grid = ''
    const n = 38
    for (let j = 0; j < n; j++) {
      const a = [], b = []
      for (let i = 0; i <= n; i++) {
        a.push(project(i/n, j/n))
        b.push(project(i/n, (j+1)/n))
      }
      grid += path(line([...a,...b.slice().reverse()])+'Z',blue,1.1,'#acc6ff')
      grid += repeat(n + 1, i => path(line([a[i], b[i]]),blue,1.03))
    }
    const [px, py] = project(20/n, 17/n)
    return `<g stroke="${blue}" opacity=".52" stroke-dasharray="3 5">
      ${repeat(9, i => path(`M${90+i*73} 0v330`,blue,.8))}
      ${repeat(4, i => path(`M0 ${70+i*58}h700`,blue,.8))}</g>
      ${grid}
      <g class="beacon">${circle(px, py, 7, '#ff582e',blue,2)}</g>
      ${path(`M${px} ${py}l44 -32h83`,blue,1.4)}
      ${circle(px+127,py-32,3,blue)}
      ${repeat(7,i => { const [x,y]=project((7+i*4)/n,(21+i%3)/n); return circle(x,y,3,blue) })}`
  }

  function wave() {
    let waves = ''
    for (let j=0; j<47; j++) {
      const points = []
      for (let x=-2; x<705; x+=4) {
        const t = j/46, center = x - 345
        const a = Math.exp(-((center/260)**2))
        const y = 158 + (t-.5)*116 + 106*a*Math.sin(.022*x + 3.5*t) + 30*a*Math.cos(.038*x-4.8*t)
        points.push([x,y])
      }
      waves += path(line(points),black,j%7 ? 1.4 : 2)
    }
    return `<g opacity=".45">${repeat(20,i => path(`M${8+i*36} 0v310`,black,.9,'none','stroke-dasharray="1 7"'))}</g>
      <g class="surf">${waves}</g>${path('M0 158H700 M475 0V310',black,1,'none','stroke-dasharray="5 6"')}
      ${circle(475,158,10,'#ff6635',black,1.5)}${circle(475,158,3,black)}`
  }

  function pages() {
    function sheet(dy, fill, ink, index) {
      return `<g transform="translate(350 ${dy}) matrix(1 .37 -1 .37 0 0)">
        <rect x="-126" y="-100" width="252" height="200" fill="${black}" stroke="${black}" stroke-width="3"/>
        <rect x="-133" y="-107" width="252" height="200" fill="${fill}" stroke="${black}" stroke-width="2"/>
        ${repeat(8, i => path(`M-105 ${-79+20*i}h${[138,80,162,91,139,164,97,125][(i+index)%8]}`,ink,i%3?4:12))}
        ${repeat(10, i => circle(95,-85+i*17,4.5,ink))}
        ${path('M78 -105V90',ink,1.6)}
      </g>`
    }
    return `${path('M0 80L700 339 M0 325L700 66 M0 187L550 -16 M148 -7L700 197',black,1,'none','stroke-dasharray="4 5" opacity=".6"')}
      ${sheet(242, '#af90e7', black, 1)}
      ${sheet(170, black, '#e4d2ff', 2)}
      <g class="float-sheet">${sheet(98, '#fffcef', black, 0)}</g>
      ${path('M117 90v151 M581 90v151 M324 185v130',black,1.4,'none','stroke-dasharray="5 4"')}
      ${[117,581].map(x=>circle(x,167,5,'#ff592e',black,1.5)).join('')}`
  }
function radar() {
    const spokes=repeat(144,i=>path(`M0 -174v${i%6?6:14}`,black,1.2,'none',`transform="rotate(${i*2.5})"`))
    let dots=''
    for(let i=0;i<240;i++){
      const a=i*2.39996, r=17+Math.sqrt(i/240)*174
      const x=r*Math.cos(a), y=r*Math.sin(a)
      const bright=i%31===0
      dots+=circle(x,y,bright?5.8:i%6?1.4:2.6,bright?'#fd5e36':black,bright?black:'none',bright?1.6:0)
      if(bright)dots+=`<g class="beacon" style="animation-delay:-${i*.04}s">${circle(x,y,11,'none',black,1.1)}</g>`
    }
    return `<g transform="translate(357 155)">
      ${repeat(14,i=>circle(0,0,17+i*16,'none',black,i%3?.6:1.5))}
      ${path('M-380 0H350 M0 -200V200 M-290 -290L290 290 M-290 290L290 -290',black,1)}
      ${spokes}${dots}
      <g class="sweep" transform="rotate(51)">${repeat(56,i=>path('M0 0V-220',black,3,'none',`transform="rotate(${-i})" opacity="${1-i/56}"`))}</g>
      ${circle(0,0,15,black)}${circle(0,0,5,paper)}
      ${path('M130 -32l73 -48h78 M-143 70l-58 40h-84',black,1.4)}
      ${circle(130,-32,9,'#ff633b',black,2)}${circle(-143,70,8,paper,black,2)}
      ${repeat(8,i=>path(`M${236+6*i} -88v-16`,black,i%2?2:4))}
    </g>`
  }
  function retention() {
    let marks=''
    for(let row=0;row<10;row++) for(let j=0;j<26;j++){
      const on=j<25-Math.floor(16*(1-Math.exp(-row/5)))
      const x=93+j*20+row*5, y=46+row*24
      const mark=circle(x,y,on?8:5,on?(j===0||j===1?paper:black):'none',black,on?1:1.25)
      marks+=j%5?mark:`<g class="blink" style="animation-delay:-${(j+row)*.16}s">${mark}</g>`
    }
    return `<g transform="rotate(-12 350 155)">${marks}</g>`
  }
  function tour() {
    const dots=[[42,218],[128,103],[238,174],[323,65],[418,193],[564,93],[652,241],[316,265]]
    const contours=repeat(32,i=>{
      const pts=[]
      for(let x=-20;x<750;x+=4){
        pts.push([x,i*13-56+39*Math.sin(.013*x+.13*i)+24*Math.cos(.023*x-.02*i)])
      }
      return path(line(pts),black,.65)
    })
    const road=line([...dots,dots[0]])
    return `<g opacity=".5">${contours}</g>${path(road,paper,13)}${path(road,black,6)}${path(road,'#ff6436',4,'none','class="travel"')}
      ${dots.map(([x,y],i)=>circle(x,y,i?12:21,i?paper:'#ff6436',black,3)+circle(x,y,4,black)).join('')}`
  }
  function money() {
    let stack=''
    for(let i=0;i<22;i++){
      const x=98+i*23,y=239-i*6-26*Math.sin(i/2.4)
      stack+=`<g class="bill" style="animation-delay:-${i*.16}s">`+path(`M${x} ${y}v${-54-i*3}l17 -8v${54+i*3}Z`,black,1.6,paper)
      stack+=path(`M${x} ${y}l-14 -6v${-54-i*3}l14 6Z`,black,1.5,black)
      stack+=path(`M${x} ${y-54-i*3}l17 -8 -14 -6 -17 8Z`,black,1.5,i%5?'#fbb03f':'#fa5225')+'</g>'
    }
    return `<g transform="translate(0 38)">${repeat(24,i=>path(`M12 ${260-i*9}l650 -131`,black,.65,'none','stroke-dasharray="3 6"'))}${stack}</g>`
  }
  function identity() {
    return `${[0,1].map(i=>`<g transform="translate(${251+i*195} 155) rotate(${i?-22:22})">
      <g class="align" style="animation-delay:-${i*2}s">${repeat(29,j=>circle(0,0,26+j*5,'none',black,1.5))}</g>
      ${circle(0,0,38,i?'#ff6238':paper,black,2)}${circle(0,0,6,black)}</g>`).join('')}
      ${path('M350 33v244 M35 155h630',black,1,'none','stroke-dasharray="4 5"')}
      ${path('M307 142v-23h23m40 0h23v23m0 26v23h-23m-40 0h-23v-23',black,3)}`
  }
  function rights() {
    const nodes=[[82,155],[244,75],[244,238],[437,84],[437,220],[606,39],[606,160],[606,278]]
    return `${repeat(12,i=>path(`M0 ${i*28}h700`,black,.5,'none','stroke-dasharray="2 4"'))}
      ${[[0,1],[0,2],[1,3],[2,3],[2,4],[3,5],[3,6],[4,6],[4,7]].map(([a,b])=>{
        const [x,y]=nodes[a], [u,v]=nodes[b], mid=(x+u)/2
        return path(`M${x} ${y}C${mid} ${y} ${mid} ${v} ${u} ${v}`,black,3,'none','class="flow"')
      }).join('')}
      ${nodes.map(([x,y],i)=>circle(x,y,33,i===0?black:i===6?'#ff6542':paper,black,2)
        +circle(x,y,23,'none',i?black:paper)+circle(x,y,8,i?black:paper)).join('')}`
  }
  function brain(){
    const layers=[8,8,5,1].map((n,k)=>Array.from({length:n},(_,i)=>[95+k*169,155+(i-(n-1)/2)*36]))
    const net=layers.slice(1).map((layer,k)=>layer.map(([x,y],j)=>
      layers[k].map(([a,b],i)=>{
        const strong=(i*7+j+k)%5===0
        return path(`M${a} ${b}C${a+78} ${b} ${x-78} ${y} ${x} ${y}`,black,strong?2.5:1,'none',
          strong?`class="current" style="animation-delay:-${(i+j)*.4}s"`:'opacity=".33"')
      }).join('')).join('')).join('')
    const hubs=layers.map((layer,k)=>layer.map(([x,y],i)=>circle(x,y,12,k===2?'#ff7748':paper,black,2)+circle(x,y,4,black)).join('')).join('')
    return `${repeat(32,i=>path(`M${i*23} 0v310`,black,.5,'none','stroke-dasharray="1 6"'))}
      ${net}${hubs}${repeat(4,i=>circle(602,155,22+i*15,'none',black,1))}
      <g class="beacon">${circle(602,155,26,black)}${circle(602,155,9,'#fd6a3c')}</g>`
  }
  function stage(){
    const stars=[[115,125,13],[595,79,24],[538,162,9],[480,39,12],[221,57,17]]
    const sky=stars.map(([x,y,k])=>path(`M${x} ${y-k*1.5}q0 ${k*1.5} ${k} ${k*1.5}q-${k} 0 -${k} ${k*1.5}q0 -${k*1.5} -${k} -${k*1.5}q${k} 0 ${k} -${k*1.5}`,black,1,paper)).join('')
    return `${circle(350,155,142,'#ffe96e')}${sky}
      <g transform="translate(350 155)"><g class="gig-spin">${repeat(29,i=>`<ellipse rx="${52+i*5.6}" ry="${21+i*1.6}" transform="rotate(${i*6})" stroke="${black}" stroke-width="3.4" fill="none"/>`)}</g>
      ${circle(0,0,17,black)}${circle(0,0,5,paper)}</g>
      <path d="M0 203Q330 360 700 209V310H0Z" fill="${black}"/>
      ${repeat(14,i=>path(`M0 ${205+8*i}Q330 ${360+2*i} 700 ${211+8*i}`,'#ff805f',1.6))}`
  }
  const drawings = [radar, retention, tour, money, identity, rights, vinyl, terrain, wave, pages, brain, stage]
  const colors = ['#fbd74f','#fba6b2','#8dd3b2','#f3b177','#acb0ff','#83cced','#ff5a35','#729dff','#d0ee55','#c9affa','#9ee5c0','#ff805f']

  const cache = new Map()
  function print(i) {
    if (!cache.has(i)) cache.set(i, `<svg viewBox="0 0 700 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="plate"
      xmlns="http://www.w3.org/2000/svg" style="background:${colors[i]}">
      ${drawings[i]()}${plus(672,28)}${plus(28,282)}
      <text x="23" y="34" font-size="15" font-weight="600" letter-spacing="1" font-family="monospace">FIG. ${String(i+1).padStart(2,'0')}</text>
    </svg>`)
    return cache.get(i)
  }
  return {print, colors}
})()
