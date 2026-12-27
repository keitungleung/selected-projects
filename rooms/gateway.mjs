// Only the public portfolio origin can use rooms from a browser. Origin
// checks are not identity. Per-room random capabilities control access.
const origin='https://keitungleung.github.io'
const roomId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const headers={'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store',
  'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type',
  'Access-Control-Max-Age':'3600','Vary':'Origin','X-Content-Type-Options':'nosniff'}
const reply=(status,body={})=>Response.json(body,{headers,status})
const digest=async key=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(key))),byte=>byte.toString(16).padStart(2,'0')).join('')

async function serve(req,env){
  if(new URL(req.url).pathname!=='/v1'||req.headers.get('Origin')!==origin)
    return new Response(null,{status:403})
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(req.method==='GET'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
    const [version,id,...extra]=(req.headers.get('Sec-WebSocket-Protocol')||'').split(/,\s*/)
    if(version!=='fieldwork-v1'||!roomId.test(id)||extra.length)return reply(400)
    return env.ROOMS.getByName(id).fetch(req)
  }
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json')return reply(400)
  const size=Number(req.headers.get('Content-Length'))
  if(!Number.isInteger(size)||size<1||size>4096||req.headers.has('Content-Encoding'))return reply(413)
  let command
  try{command=await req.json()}catch{return reply(400)}
  if(!command||typeof command.key!=='string'||!/^[a-f0-9]{64}$/.test(command.key))return reply(400)
  const {op,ballot,slot,value}=command
  const creating=op==='create'
  const id=creating?crypto.randomUUID():command.id
  if(typeof id!=='string'||!roomId.test(id)||!['create','read','rate','delete'].includes(op))return reply(400)
  if(creating&&!await env.ROOMS.getByName('admission').reserve())return reply(429)
  const key=await digest(command.key)
  const {status,body}=await env.ROOMS.getByName(id).interact(key,{op,ballot,slot,value})
  return reply(status,body?{...body,id}:{})
}

export default {
  async fetch(req,env){
    try{return await serve(req,env)}
    catch{return reply(503)}
  }
}
