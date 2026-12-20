export function comment(rows, request) {
  const { action, ticket, id, author } = request
  const text = typeof request.text === 'string' ? request.text.trim() : ''
  if (!text) return { status: 400, rows }
  const index = rows.findIndex((row) => row.ticket === ticket && row.id === id)
  if (action === 'POST') {
    if (index !== -1) return { status: 409, rows }
    return { status: 201, rows: [...rows, { ticket, id, author, text }] }
  }
  if (index === -1) return { status: 404, rows }
  if (rows[index].author !== author) return { status: 403, rows }
  const updated = [...rows]
  updated[index] = { ...rows[index], text }
  return { status: 200, rows: updated }
}
