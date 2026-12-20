import { createServer } from 'node:http'
import * as service from './src/billing.js'

const sample = {
  balance: 160,
  plans: [
    {
      id: 'a',
      due: 2,
      every: 3,
      cents: 50,
    },
    {
      id: 'b',
      due: 3,
      every: 2,
      cents: 30,
    },
  ],
  today: 5,
}

function preview(input) {
  return service.settle(input.balance, input.plans, input.today)
}

createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json')
  if (request.url !== '/' || !['GET', 'POST'].includes(request.method)) {
    response.writeHead(404).end(JSON.stringify({ error: 'Use GET or POST /' }))
    return
  }
  try {
    let input = sample
    if (request.method === 'POST') {
      let body = ''
      request.setEncoding('utf8')
      for await (const chunk of request) body += chunk
      input = JSON.parse(body)
    }
    const output = preview(input)
    response.end(JSON.stringify({ input, output }, null, 2))
  } catch (error) {
    response.writeHead(400).end(JSON.stringify({ error: error.message }))
  }
}).listen(3000, () => console.log('Listening on port 3000'))
