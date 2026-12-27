// Live rooms are the only networked feature. A socket only says that the
// revision changed. Every read and edit goes through the server's role check.
const RoomSync=(()=>{
  const endpoint='https://fieldwork-scout-rooms.pages.dev/v1'
  const possible=()=>location.protocol==='https:'&&!!window.crypto?.getRandomValues
  async function post(command){
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),12000)
    try{
      const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(command),signal:controller.signal})
      if(!res.ok)throw Object.assign(new Error('Room service'),{status:res.status})
      return await res.json()
    }finally{clearTimeout(timer)}
  }
  async function create(ballot){
    const key=Sessions.newKey()
    const {id,until}=await post({op:'create',ballot,key})
    if(!Panel.roomId(id)||!Number.isSafeInteger(until))throw Error('Invalid room')
    Sessions.rememberRoom({id,key,until,role:0,week:ballot.week,size:ballot.ids.length})
    return id
  }

  function connect(id,update){
    const prior=Sessions.rooms().find(x=>x.id===id)
    const key=prior?.key||Sessions.newKey()
    const pending=new Map((Array.isArray(prior?.pending)?prior.pending:[]).filter(t=>
      Array.isArray(t)&&Number.isInteger(t[0])&&t[0]>=0&&t[0]<prior.size&&Panel.validScore(t[1])))
    let view,ws,timer,backoff=0,desired=0,running=false,stopped=false,connected=false
    let state='Connecting',fatal=''
    function remember(){
      if(!view)return
      Sessions.rememberRoom({id,key,week:view.week,size:view.ids.length,until:view.until,role:view.role,pending:[...pending]})
    }
    function publish(){
      if(!stopped)update({view,pending:new Map(pending),state,fatal})
    }
    function schedule(delay){
      clearTimeout(timer)
      if(!stopped)timer=setTimeout(sync,delay)
    }
    function changed(){
      if(stopped||document.hidden)return
      if(!running)schedule(40)
    }
    function watch(){
      if(ws||stopped||document.hidden||!window.WebSocket)return
      try{
        const socket=new WebSocket(endpoint.replace('https:','wss:'),['fieldwork-v1',id])
        ws=socket
        socket.onopen=()=>{
          if(ws!==socket)return
          connected=true
          changed()
        }
        socket.onmessage=e=>{
          if(ws!==socket||!/^\d+$/.test(e.data))return
          desired=Number(e.data)
          if(!desired||desired>view.rev)changed()
        }
        socket.onclose=()=>{
          if(ws!==socket)return
          ws=null;connected=false
          if(!running)schedule(2500)
        }
      }catch{/* HTTPS polling remains available. */}
    }
    function end(message,forget){
      fatal=message
      if(forget)Sessions.rememberRoom({id})
      publish()
      close()
    }
    async function sync(){
      if(stopped||running)return
      running=true
      const edit=pending.entries().next().value
      const [slot,value]=edit||[]
      let delay=5000
      try{
        const data=await post({id,key,op:edit?'rate':'read',slot,value})
        if(stopped)return
        if(!Panel.valid(data,id))throw Error('Incompatible room')
        const repaint=!view||view.rev!==data.rev||!!edit
        view=data
        if(edit&&pending.get(slot)===value)pending.delete(slot)
        if(repaint)remember()
        backoff=0
        watch()
        const next=pending.size?'Saving':connected?'Live':'Auto-refresh'
        if(repaint||next!==state){state=next;publish()}
        delay=pending.size||desired>view.rev?50:connected?30000:5000
      }catch(e){
        if(stopped)return
        if(e.status===410)return end('This room has expired or the host deleted it.',true)
        if(e.status===409)return end('This room already has 24 scouts.',true)
        if(e.status===400||e.status===403)return end('This room could not be opened. Check your link and use the public portfolio.',false)
        state=pending.size?'Waiting to sync':'Reconnecting'
        publish()
        delay=Math.min(30000,1500*2**backoff++)
      }finally{
        running=false
        if(!stopped&&(!document.hidden||pending.size))schedule(delay)
      }
    }
    function visibility(){
      if(document.hidden){
        const prev=ws
        ws=null;connected=false
        prev?.close()
        if(!pending.size)clearTimeout(timer)
      }else changed()
    }
    function close(){
      stopped=true
      clearTimeout(timer)
      ws?.close()
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('online',changed)
    }
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('online',changed)
    sync()
    return {close,refresh:changed,
      rate(slot,value){
        if(!view||view.role===0||stopped)return
        if((pending.get(slot)??view.own?.[slot])===value)return
        pending.set(slot,value)
        remember()
        state='Saving'
        publish()
        if(!running)schedule(0)
      },
      async remove(){
        if(view?.role!==0)return
        await post({op:'delete',id,key})
        end('You deleted this room. The invitation has stopped working.',true)
      }
    }
  }
  return {connect,create,possible}
})()
