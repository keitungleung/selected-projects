import { DurableObject } from 'cloudflare:workers'

// This Worker has no public route. The Pages gateway calls a separate object
// per room. Only the admission counter is shared and contains no browser IDs.
const lifetime=7*24*60*60*1000
const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
const valid=n=>index(n,101)
const error=status=>({status})
function invitation(input){
  if(!input)return null
  const {ids,host,week,method,seed,epochs}=input
  if(![12,20,28,36].includes(week)||!['blend','net','peers'].includes(method)||
    !index(seed,2**32)||![5,20,60,160].includes(epochs)||
    !Array.isArray(ids)||!ids.length||ids.length>240||!ids.every((id,i)=>index(id,240)&&(!i||id>ids[i-1]))||
    !Array.isArray(host)||host.length!==ids.length||!host.every(n=>n===null||valid(n)))return null
  return {ids,host,week,method,seed,epochs}
}

function view(r,key){
  const {ids,week,rev,until}=r
  const role=r.roles[key]??null
  const own=role?r.guests[role-1]:null
  const result={ids,week,rev,until,role,own}
  if(role===0||own?.every(valid)){
    const {host,guests,method,seed,epochs}=r
    result.panel={host,guests,method,seed,epochs}
  }
  return {status:200,body:result}
}

export class ScoutRoom extends DurableObject {
  reserve(){
    const kv=this.ctx.storage.kv,now=Date.now()
    const count=kv.get('count')||{}
    const day=Math.floor(now/86400000),minute=Math.floor(now/60000)
    const total=count.day===day?count.total+1:1
    const burst=count.minute===minute?count.burst+1:1
    if(total>1000||burst>30)return false
    kv.put('count',{day,minute,total,burst})
    return true
  }

  async interact(key,{op,ballot,slot,value}){
    const storage=this.ctx.storage,kv=storage.kv
    const r=kv.get('room')
    if(op==='create'){
      const data=invitation(ballot)
      if(!data||r)return error(400)
      const until=Date.now()+lifetime
      kv.put('room',{...data,roles:{[key]:0},guests:[],rev:1,until})
      await storage.setAlarm(until)
      return {status:201,body:{until}}
    }
    if(!r||r.until<=Date.now())return error(410)
    if(op==='read')return view(r,key)
    if(op==='delete'){
      if(r.roles[key]!==0)return error(403)
      await this.erase()
      return {status:200,body:{ended:true}}
    }
    if(op!=='rate'||!index(slot,r.ids.length)||!valid(value))return error(400)
    if(r.roles[key]===0)return error(403)
    if(!r.roles[key]){
      if(r.guests.length>=24)return error(409)
      r.guests.push(Array(r.ids.length).fill(null))
      r.roles[key]=r.guests.length
    }
    const votes=r.guests[r.roles[key]-1]
    if(votes[slot]!==value){
      const now=Date.now()
      if(!r.window||now-r.window>=1000){r.window=now;r.writes=0}
      if(++r.writes>60)return error(429)
      votes[slot]=value
      r.rev++
      kv.put('room',r)
      this.notify(r.rev)
    }
    return view(r,key)
  }

  // Sockets carry invalidations only. Each browser fetches a fresh view with
  // its own proof, including after a disconnect or hibernation.
  fetch(request){
    const r=this.ctx.storage.kv.get('room')
    if(!r||r.until<=Date.now())return new Response(null,{status:410})
    if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket'||this.ctx.getWebSockets().length>=64)
      return new Response(null,{status:429})
    const [client,server]=Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    server.send(String(r.rev))
    return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':'fieldwork-v1'}})
  }
  notify(rev){
    for(const ws of this.ctx.getWebSockets()){
      try{
        ws.send(String(rev))
        if(!rev)ws.close(1000,'Room ended')
      }catch{/* Closed peers cannot affect other readers. */}
    }
  }
  webSocketMessage(ws){ws.close(1008,'Receive only')}
  webSocketClose(ws,code){if(code!==1006)ws.close(1000)}
  webSocketError(ws){ws.close(1011)}
  async erase(){
    this.ctx.storage.kv.delete('room')
    this.notify(0)
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }
  async alarm(){
    const r=this.ctx.storage.kv.get('room')
    if(r&&r.until>Date.now())return this.ctx.storage.setAlarm(r.until)
    await this.erase()
  }
}

export default {fetch(){return new Response(null,{status:404})}}
