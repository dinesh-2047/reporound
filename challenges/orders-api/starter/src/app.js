import express from 'express'
export function createApp() {
  const app = express()
  const orders = new Map()
  app.use(express.json())
  app.use((req,res,next)=>{
    res.set('Access-Control-Allow-Origin','*')
    res.set('Access-Control-Allow-Headers','Content-Type')
    res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
    if(req.method==='OPTIONS') return res.sendStatus(204)
    next()
  })
  app.get('/orders', (req,res) => res.json([...orders.values()]))
  app.post('/orders', (req,res) => {
    const order = req.body
    orders.set(order.id, order)
    res.status(200).json(order)
  })
  return app
}
