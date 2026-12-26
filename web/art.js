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
      <g transform="rotate(-23)">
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
      ${circle(px, py, 7, '#ff582e',blue,2)}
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
      ${waves}${path('M0 158H700 M475 0V310',black,1,'none','stroke-dasharray="5 6"')}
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
      ${sheet(98, '#fffcef', black, 0)}
      ${path('M117 90v151 M581 90v151 M324 185v130',black,1.4,'none','stroke-dasharray="5 4"')}
      ${[117,581].map(x=>circle(x,167,5,'#ff592e',black,1.5)).join('')}`
  }
  const drawings = [vinyl, terrain, wave, pages]
  const colors = ['#ff5a35', '#729dff', '#d0ee55', '#c9affa']
  const cache = new Map()
  function print(i) {
    if (!cache.has(i)) cache.set(i, `<svg viewBox="0 0 700 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="plate"
      xmlns="http://www.w3.org/2000/svg" style="background:${colors[i]}">
      ${drawings[i]()}${plus(672,28)}${plus(28,282)}
      <text x="23" y="34" font-size="15" font-weight="600" letter-spacing="1" font-family="monospace">FIG. 0${i+1}</text>
    </svg>`)
    return cache.get(i)
  }
  return {print, colors}
})()
