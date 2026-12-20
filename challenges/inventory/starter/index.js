import http from 'node:http'
import * as feature from './src/inventory.js'
http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json')
 try {
 const sample=await ((async()=>{const s=feature.inventory(1);return Promise.all([s.reserve('a',1),s.reserve('b',1)])})())
 res.end(JSON.stringify({module:'inventory.js',sample},null,2))
 }catch(e){res.statusCode=500;res.end(JSON.stringify({message:e.message}))}
}).listen(3000,()=>console.log('Listening on port 3000'))
