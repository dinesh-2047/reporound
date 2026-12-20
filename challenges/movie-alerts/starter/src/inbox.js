export function release(inbox, follows, movie) {
  const result = [...inbox]
  for (const [user, actor] of follows) {
    if (movie.cast.includes(actor)) result.push({ user, movie: movie.id, read: false })
  }
  return result
}

export function unread(inbox, user) {
  return inbox.filter((row) => !row.read).length
}

export function markRead(inbox, user, movie) {
  return inbox.map((row) => (row.movie === movie ? { ...row, read: true } : row))
}
