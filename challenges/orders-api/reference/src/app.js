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
  app.get('/orders/:id', (req,res) => {
    const order = orders.get(req.params.id)
    if (!order) return res.sendStatus(404)
    res.json(order)
  })
  app.post('/orders', (req,res) => {
    const order = req.body
    if (typeof order?.id !== 'string' || !order.id.trim() || !Number.isInteger(order.qty) || order.qty < 1) {
      return res.sendStatus(400)
    }
    if (order.sku !== 'pen' || order.qty > 5) return res.sendStatus(422)
    if (orders.has(order.id)) return res.sendStatus(409)
    orders.set(order.id, order)
    res.status(201).json(order)
  })
  return app
}
