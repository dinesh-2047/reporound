export function release(inbox, follows, movie) {
  const cast = new Set(movie.cast)
  const sent = new Set(inbox.filter((row) => row.movie === movie.id).map((row) => row.user))
  const result = [...inbox]
  for (const [user, actor] of follows) {
    if (!cast.has(actor) || sent.has(user)) continue
    result.push({ user, movie: movie.id, read: false })
    sent.add(user)
  }
  return result
}

export function unread(inbox, user) {
  return inbox.filter((row) => row.user === user && !row.read).length
}

export function markRead(inbox, user, movie) {
  return inbox.map((row) => (row.user === user && row.movie === movie ? { ...row, read: true } : row))
}
