import * as m from './src/cart.js'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('./src/cart.js','utf8')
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

const rows=await run([["Replace quantity",4,async()=>(m.update([{sku:'a',qty:2}],'a',4)[0].qty)],
["Remove an item",0,async()=>(m.update([{sku:'a',qty:2}],'a',0).length)],
["Reject negatives",2,async()=>(m.update([{sku:'a',qty:2}],'a',-1)[0].qty)],
["Ignore fractions",2,async()=>(m.update([{sku:'a',qty:2}],'a',1.5)[0].qty)],
["Handle unknown SKU",2,async()=>(m.update([{sku:'a',qty:2}],'b',5)[0].qty)],
["Do not mutate input",2,async()=>((()=>{const a=[{sku:'a',qty:2}];m.update(a,'a',9);return a[0].qty})())],
["Calculate a line total",597,async()=>(m.total([{qty:3,price:199}]))],
["Apply percentage",180,async()=>(m.total([{qty:2,price:100}],10))],
["Clamp high discount",0,async()=>(m.total([{qty:1,price:200}],140))],
["Clamp low discount",200,async()=>(m.total([{qty:1,price:200}],-5))],
["Round basket once",3,async()=>(m.total([{qty:1,price:3},{qty:1,price:3}],50))],
["Empty basket",0,async()=>(m.total([]))],
["No debugger statements or console logs",true,async()=>(!/(?:debugger\b|console\.log\s*\()/.test(source))],
["Keep lines within 120 characters",true,async()=>(source.split('\n').every(line=>line.length<=120))]],source)
writeFileSync('rr-results.json', JSON.stringify(rows))
process.exit(rows.some(row=>row.status!=='passed')?1:0)