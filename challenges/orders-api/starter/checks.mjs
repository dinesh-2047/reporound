import * as m from './src/app.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/app.js','utf8')
async function run(tests, source) {
 const rows=[]
 for(const [name,expected,call] of tests){
  const start=performance.now()
  let timeout,actual,error
  try {
   actual=await Promise.race([call(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Test timeout')),3500)})])
   if (JSON.stringify(actual)!==JSON.stringify(expected)) error='Expected '+JSON.stringify(expected)+' but received '+String(JSON.stringify(actual)).slice(0,500)
  }catch(e){error=String(e).slice(0,500)}
  finally{clearTimeout(timeout)}
  let output
  try{output=JSON.parse(JSON.stringify(actual).slice(0,1500))}catch{output=String(actual).slice(0,500)}
  rows.push({name,status:error?'failed':'passed',actual:output,error,duration:Math.round(performance.now()-start)})
  console.log(error?'FAIL':'PASS',name,error||'')
 }
 return rows
}

const rows=await run([["New order",201,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":1}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Missing id",400,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"sku":"pen","qty":1}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Zero units",400,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":0}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Fractional units",400,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":1.5}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Unknown product",422,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"chair","qty":1}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Stock limit",422,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":6}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Reject retries",409,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":1},{"id":"A","sku":"pen","qty":1}]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Fetch by id",{"id":"A","sku":"pen","qty":1},async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":1},"/orders/A"]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return await response.json()}finally{server.close()}})())],
["Missing order",404,async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of ["/orders/B"]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return response.status}finally{server.close()}})())],
["Empty list",[],async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of ["/orders"]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return await response.json()}finally{server.close()}})())],
["Preserve original",[{"id":"A","sku":"pen","qty":1}],async()=>((async()=>{const server=m.createApp().listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));try{let response;for(const item of [{"id":"A","sku":"pen","qty":1},{"id":"A","sku":"pen","qty":3},"/orders"]){const isGet=typeof item==='string';response=await fetch('http://127.0.0.1:'+server.address().port+(isGet?item:'/orders'),isGet?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)})}return await response.json()}finally{server.close()}})())],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)