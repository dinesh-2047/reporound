import http from 'node:http'
import * as feature from './src/queue.js'
http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json')
 try {
 const sample=await ((async()=>{const q=feature.queue();q.add('export',()=>42);return q.run()})())
 res.end(JSON.stringify({module:'queue.js',sample},null,2))
 }catch(e){res.statusCode=500;res.end(JSON.stringify({message:e.message}))}
}).listen(3000,()=>console.log('Listening on port 3000'))
