// Walk forward by eight weeks. Every model is blind to every row from its test artists.
const Learning = (() => {
  const names = ['Momentum','Repeat fans','Save rate','Market reach','Track depth','Rising weeks','Log listeners','Risk points']
  const folds = 5, width = 8, K = 15
  const avg = a => a.reduce((s,x)=>s+x,0)/a.length
  const sigmoid = z => 1/(1+Math.exp(-z))
  const dot = (x,w) => {
    let v=0
    for(let i=0;i<x.length;i++) v+=x[i]*w[i]
    return v
  }
  function features(r) {
    return [...r.raw,Math.log10(r.listeners),r.penalty]
  }
  function partition(model,week,fold) {
    const train=[],test=[]
    if (!model.weeks.slice(1).includes(week)) throw new RangeError('No prior checkpoint')
    model.weeks.forEach((w,t)=>{
      if (w>week) return
      for(const r of model.frames[t]){
        if(!r.raw || !model.eligible.includes(r.status)) continue
        const same=r.artist%folds===fold
        const row={artist:r.artist,week:w,x:features(r)}
        if(w+8<=week && !same && r.hit!==null) train.push({...row,y:Number(r.hit)})
        if(w===week && same) test.push(row)
      }
    })
    if(train.length<K)throw new RangeError('Insufficient training history')
    const center=names.map((_,i)=>avg(train.map(r=>r.x[i])))
    const scale=center.map((m,i)=>Math.sqrt(avg(train.map(r=>(r.x[i]-m)**2))) || 1)
    const standard=x=>x.map((a,i)=>Math.max(-3,Math.min(3,(a-center[i])/scale[i])))
    for (const r of train) r.z=standard(r.x)
    return {fold,train,test,standard,center,scale,prior:avg(train.map(r=>r.y))}
  }

  // Binary cross-entropy, full-batch backpropagation. Each snapshot has a fixed seed.
  function train(fold,epochs,seed) {
    const {train:samples,prior}=fold
    let state=seed
    const random=()=>((state=(1664525*state+1013904223)>>>0)/4294967296-.5)*.72
    const zeros=n=>Array(n).fill(0)
    const make=f=>Array.from({length:width},f)
    const w=make(()=>names.map(random)), b=zeros(width), v=make(random)
    let bias=Math.log((prior+.001)/(1-prior+.001))
    const hidden=z=>w.map((weights,j)=>Math.tanh(b[j]+dot(z,weights)))
    const neural=z=>sigmoid(dot(hidden(z),v)+bias)
    const loss=[]
    const rate=.2/samples.length
    for(let epoch=0;epoch<=epochs;epoch++){
      const dw=make(()=>zeros(names.length)),db=zeros(width),dv=zeros(width)
      let cost=0,err=0
      for(const {z,y} of samples){
        const h=hidden(z)
        const logit=dot(h,v)+bias, delta=sigmoid(logit)-y
        cost+=Math.log1p(Math.exp(logit))-y*logit
        err+=delta
        for(let j=0;j<width;j++){
          dv[j]+=delta*h[j]
          const g=delta*v[j]*(1-h[j]*h[j])
          db[j]+=g
          for(let i=0;i<z.length;i++)dw[j][i]+=g*z[i]
        }
      }
      loss.push(cost/samples.length)
      if(epoch===epochs)break
      bias-=rate*err
      for(let j=0;j<width;j++){
        v[j]-=rate*dv[j]; b[j]-=rate*db[j]
        for(let i=0;i<names.length;i++)w[j][i]-=rate*dw[j][i]
      }
    }
    function neighbors(z){
      const byArtist=new Map()
      for(const r of samples) {
        let d=0
        for(let i=0;i<z.length;i++)d+=(z[i]-r.z[i])**2
        if(!byArtist.has(r.artist)||d<byArtist.get(r.artist).d) byArtist.set(r.artist,{...r,d})
      }
      return [...byArtist.values()].sort((a,b)=>a.d-b.d || a.artist-b.artist).slice(0,K)
    }
    function predict(x){
      const z=fold.standard(x), net=neural(z), nearest=neighbors(z)
      const peers=avg(nearest.map(r=>r.y))
      return {net,peers,base:prior,blend:(net+peers)/2}
    }
    return {...fold,hidden,neural,neighbors,predict,w,b,v,bias,loss}
  }

  // Exact Shapley values for a single reference at the training mean.
  function explain(model,x) {
    const z=model.standard(x), n=z.length, size=2**n
    const scores=Array.from({length:size},(_,mask)=>model.neural(z.map((v,i)=>(mask>>i)&1?v:0)))
    const fac=[1]
    for(let i=1;i<=n;i++)fac.push(fac.at(-1)*i)
    const effects=z.map((_,i)=>{
      let sum=0
      for(let mask=0;mask<size;mask++){
        if(mask & (1<<i))continue
        let k=0
        for(let bits=mask;bits;bits&=bits-1)k++
        sum+=(scores[mask|(1<<i)]-scores[mask])*fac[k]*fac[n-k-1]/fac[n]
      }
      return sum
    })
    return {reference:scores[0],effects,z,h:model.hidden(z),net:scores.at(-1)}
  }
  function fit(model,week,epochs=60,seed=41){
    const models=Array.from({length:folds},(_,i)=>train(partition(model,week,i),epochs,seed+31*i))
    const rows=models.flatMap(m=>m.test.map(r=>({...r,...m.predict(r.x),fold:m.fold})))
    return {models,rows}
  }
  function evaluate(model,run,week,key='blend',threshold=.5){
    const labels=new Map(model.frames[model.weeks.indexOf(week)].map(r=>[r.artist,r.hit]))
    if(run.rows.some(r=>r.week!==week))throw new RangeError('Misaligned outcomes')
    const rows=run.rows.filter(r=>labels.get(r.artist)!=null)
      .map(r=>({...r,y:Number(labels.get(r.artist)),p:r[key]}))
    const picked=rows.filter(r=>r.p>=threshold)
    const bins=Array.from({length:5},(_,i)=>{
      const bin=rows.filter(r=>Math.min(4,Math.floor(5*r.p))===i)
      return {n:bin.length,p:bin.length?avg(bin.map(r=>r.p)):null,y:bin.length?avg(bin.map(r=>r.y)):null}
    })
    return {rows,bins,brier:avg(rows.map(r=>(r.p-r.y)**2)),picked:picked.length,
      hits:picked.filter(r=>r.y).length,missed:rows.filter(r=>r.y && r.p<threshold).length}
  }
  return {names,partition,train,explain,fit,evaluate}
})()
if(typeof module!=='undefined')module.exports=Learning
