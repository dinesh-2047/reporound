import { createServer } from 'node:http'
import * as service from './src/comments.js'

const sample = {
  rows: [],
  request: {
    action: 'POST',
    ticket: 'A',
    id: '1',
    author: 'jo',
    text: 'First',
  },
}

function preview(input) {
  return service.comment(input.rows, input.request)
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
