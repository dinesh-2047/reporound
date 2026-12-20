import * as m from './src/shipping.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/shipping.js','utf8')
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

const rows=await run([["First 500 g",500,async()=>(m.shipping(500))],
["Light parcel",500,async()=>(m.shipping(250))],
["Express delivery",900,async()=>(m.shipping(300, 'express'))],
["One gram over",650,async()=>(m.shipping(501))],
["Two full blocks",650,async()=>(m.shipping(1000))],
["Additional express blocks",1200,async()=>(m.shipping(1250, 'express'))],
["Zero weight",0,async()=>(m.shipping(0))],
["Fractional weight",0,async()=>(m.shipping(120.5))],
["Non-finite weight",0,async()=>(m.shipping(Infinity))],
["Unsafe integer",0,async()=>(m.shipping(2**53))],
["Unknown shipping method",0,async()=>(m.shipping(250, 'priority'))],
["Non-string method",0,async()=>(m.shipping(250, ['standard']))],
["Negative weight",0,async()=>(m.shipping(-5))],
["Explicit standard rate",500,async()=>(m.shipping(499, 'standard'))],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)