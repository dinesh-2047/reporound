import * as m from './src/queue.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/queue.js','utf8')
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

const rows=await run([["Single worker",1,async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}fill();await q.run();return peak})())],
["Two workers",2,async()=>((async()=>{const q=m.queue(2),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}fill();await q.run();return peak})())],
["Zero limit",1,async()=>((async()=>{const q=m.queue(0),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}fill();await q.run();return peak})())],
["Resolve return value",7,async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',async()=>7);return (await q.run()).a})())],
["Recover after retry",2,async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',()=>{if(n++===0)throw Error();return 2},0,1);return (await q.run()).a})())],
["Respect retry limit",3,async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',async()=>{n++;throw Error()},0,2);await q.run();return n})())],
["Persist failure","failed",async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',()=>{throw Error()});return (await q.run()).a})())],
["Priority order",[2,1],async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',()=>seq.push(1));q.add('b',()=>seq.push(2),3);await q.run();return seq})())],
["Stable order",[1,2],async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('a',()=>seq.push(1));q.add('b',()=>seq.push(2));await q.run();return seq})())],
["Cancel pending job",[],async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('x',()=>3);q.cancel('x');return Object.keys(await q.run())})())],
["Cancel once",[true,false],async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}q.add('x',()=>3);return [q.cancel('x'),q.cancel('x')]})())],
["Empty run",{},async()=>((async()=>{const q=m.queue(1),seq=[];let n=0,peak=0;function fill(){for(let i=0;i<4;i++)q.add(String(i),async()=>{peak=Math.max(peak,++n);await new Promise(r=>setTimeout(r,5));n--})}return await q.run()})())],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)