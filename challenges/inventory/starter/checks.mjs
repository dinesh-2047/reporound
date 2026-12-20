import * as m from './src/inventory.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/inventory.js','utf8')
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

const rows=await run([["Reserve units",true,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return await s.reserve('a',2)})())],
["Reject zero",false,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return await s.reserve('a',0)})())],
["Reject fractions",false,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return await s.reserve('a',0.5)})())],
["Reject overbooking",false,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return await s.reserve('a',3)})())],
["Check expiry interval",false,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return await s.reserve('a',1,-1)})())],
["Competing buyers",1,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);return (await Promise.all([s.reserve('a',2),s.reserve('b',2)])).filter(Boolean).length})())],
["Safe retries",1,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);await s.reserve('a',1);await s.reserve('a',1);return s.available()})())],
["Reject conflicting retry",false,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);await s.reserve('a',2);return await s.reserve('a',1)})())],
["Restore at deadline",2,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);await s.reserve('a',2,5);t=5;return s.available()})())],
["Reuse after expiry",true,async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);await s.reserve('a',2,5);t=8;return await s.reserve('a',2)})())],
["Release exactly once",[true,false,2],async()=>((async()=>{let t=0;const s=m.inventory(2,()=>t);await s.reserve('a',1);return [s.release('a'),s.release('a'),s.available()]})())],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)