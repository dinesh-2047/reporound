import http from 'node:http'
import * as feature from './src/cart.js'
http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json')
 try {
 const sample=await (feature.total([{sku:'A',price:100,qty:3}],10))
 res.end(JSON.stringify({module:'cart.js',sample},null,2))
 }catch(e){res.statusCode=500;res.end(JSON.stringify({message:e.message}))}
}).listen(3000,()=>console.log('Listening on port 3000'))
