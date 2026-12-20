export function comment(rows, request) {
  const { action, ticket, id, author, text } = request
  if (!text) return { status: 400, rows }
  const found = rows.find((row) => row.id === id)
  if (action === 'POST') {
    if (found) return { status: 409, rows }
    rows.concat({ ticket, id, author, text })
    return { status: 201, rows }
  }
  if (!found) return { status: 404, rows }
  return { status: 200, rows: rows.map((row) => (row.id === id ? { ...row, text } : row)) }
}
