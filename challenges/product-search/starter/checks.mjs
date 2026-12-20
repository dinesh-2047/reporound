import * as m from './src/search.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/search.js','utf8')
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

const rows=await run([["Debounce typing",1,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');s.search('b');await tick();return calls.length})())],
["Skip identical queries",1,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');await tick();s.search('a');await tick();return calls.length})())],
["Cancel pending work",0,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');s.dispose();await tick();return calls.length})())],
["Ignore old response",["b1"],async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('slow');await tick();s.search('b');await tick();release();await tick();return last.items})())],
["Append results",["a1","a2"],async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');await tick();await s.more();return last.items})())],
["Advance page","a3",async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');await tick();await s.more();await s.more();return calls.at(-1)})())],
["Reset page",["b1"],async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');await tick();await s.more();s.search('b');await tick();return last.items})())],
["Avoid empty loads",0,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);await s.more();return calls.length})())],
["Show loading",true,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('slow');await tick();return last.loading})())],
["Display failure","Offline",async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('bad');await tick();return last.error})())],
["Finish loading",false,async()=>((async()=>{let last,release;const calls=[],tick=()=>new Promise(r=>setTimeout(r,15));const s=m.createSearch(async(q,p)=>{calls.push(q+p);if(q==='slow')await new Promise(r=>release=r);if(q==='bad')throw Error('Offline');return [q+p]},state=>last=state,2);s.search('a');await tick();return last.loading})())],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)