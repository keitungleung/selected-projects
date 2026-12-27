// Exercise the deployed contract with one throwaway, fictional room.
// Run against the local simulator by default. Set ROOM_API for a release check.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import WebSocket from 'ws'
import {readFileSync} from 'node:fs'
let runtime
let base=process.env.ROOM_API
if(!base){
  const {Miniflare}=await import('miniflare')
  const config=(name,file)=>({name,compatibilityDate:'2026-12-27',
    manifest:{mainModule:file,modules:{[file]:{type:'esm',contents:readFileSync('rooms/'+file,'utf8')}}},
    env:{ROOMS:{type:'durable-object',worker:'rooms',exportName:'ScoutRoom'}}})
  runtime=new Miniflare({workers:[
    {config:config('gateway','gateway.mjs')},
    {config:{...config('rooms','worker.mjs'),exports:{ScoutRoom:{type:'durable-object',storage:'sqlite'}}}}
  ]})
  base=(await runtime.ready).origin
}
const origin='https://keitungleung.github.io'
const ballot={week:36,ids:[0,15],host:[30,79],method:'net',epochs:60,seed:41}
const [host,a,b]=Array.from({length:3},()=>randomBytes(32).toString('hex'))
let id,socket
async function send(key,op,extra={},status=200){
  const res=await fetch(base+'/v1',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({id,key,op,...extra}),signal:AbortSignal.timeout(12000)})
  assert.equal(res.status,status,op+' returned '+res.status)
  return res.json()
}
try{
  const create=await send(host,'create',{ballot},201)
  id=create.id
  assert.ok(create.until>Date.now())
  const r=await send(host,'read')
  assert.equal(r.role,0)
  assert.deepEqual(r.panel.host,ballot.host)
  assert.deepEqual(r.panel.guests,[])
  assert.ok(!(await send(a,'read')).panel)
  await send(a,'delete',{},403)
  await send(host,'rate',{slot:0,value:100},403)
  await send(b,'rate',{slot:0,value:120},400)
  console.log('Host ownership, scoring bounds and guest separation passed')
  socket=new WebSocket(base.replace(/^http/,'ws')+'/v1',['fieldwork-v1',id],{origin,handshakeTimeout:9000})
  function message(){
    return new Promise((yes,no)=>{
      const timer=setTimeout(()=>no(Error('Expected a live update')),9000)
      socket.once('message',bytes=>{clearTimeout(timer);yes(+bytes)})
      socket.once('error',err=>{clearTimeout(timer);no(err)})
    })
  }
  assert.equal(await message(),r.rev)
  const changed=message()
  const partial=await send(a,'rate',{slot:0,value:0})
  assert.equal(await changed,partial.rev)
  assert.equal(partial.panel,undefined)
  assert.deepEqual(partial.own,[0,null])
  const [ra,rb]=await Promise.all([send(a,'rate',{slot:1,value:65}),send(b,'rate',{slot:0,value:99})])
  assert.equal(rb.panel,undefined)
  assert.equal(ra.role,1)
  assert.equal(rb.role,2)
  assert.deepEqual((await send(host,'read')).panel.guests,[[0,65],[99,null]])
  const full=await send(b,'rate',{slot:1,value:100})
  const same=await send(b,'rate',{slot:1,value:100})
  assert.equal(same.rev,full.rev)
  const edit=await send(a,'rate',{slot:0,value:82})
  assert.deepEqual(edit.panel.guests,[[82,65],[99,100]])
  assert.deepEqual((await send(host,'read')).panel.guests,edit.panel.guests)
  assert.ok(!JSON.stringify(edit).includes(a))
  console.log('Socket notification, simultaneous votes, retry and edit passed')
}finally{
  socket?.terminate()
  if(id){
    await send(host,'delete')
    await send(a,'read',{},410)
    console.log('Temporary room removed and unavailability verified')
  }
  await runtime?.dispose()
}
