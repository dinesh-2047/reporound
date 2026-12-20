export function queue(limit = 2) {
  const pending = []
  function add(id, work, priority = 0, retries = 0) {
    pending.push({ id, work, priority, retries })
  }
  function cancel(id) {
    const index = pending.findIndex(job => job.id === id)
    if (index < 0) return false
    pending.splice(index, 1)
    return true
  }
  async function run() {
    const results = {}
    pending.sort((a,b) => b.priority - a.priority)
    async function worker() {
      while (pending.length) {
        const job = pending.shift()
        for (;;) {
          try {
            results[job.id] = await job.work()
            break
          } catch {
            if (job.retries-- <= 0) {
              results[job.id] = 'failed'
              break
            }
          }
        }
      }
    }
    await Promise.all(Array.from({length: Math.max(1,limit)}, worker))
    return results
  }
  return { add, cancel, run }
}
