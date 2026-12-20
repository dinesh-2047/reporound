import { createServer } from 'node:http'
import * as service from './src/inbox.js'

const sample = {
  inbox: [],
  follows: [
    ['mira', 'a'],
    ['mira', 'b'],
    ['leo', 'a'],
  ],
  movie: {
    id: 'f',
    cast: ['a', 'b'],
  },
  viewer: 'mira',
}

function preview(input) {
  const inbox = service.release(input.inbox, input.follows, input.movie)
  return { inbox, unread: service.unread(inbox, input.viewer) }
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
