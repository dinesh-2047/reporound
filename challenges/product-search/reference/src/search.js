export function createSearch(fetchPage, render, wait = 250) {
  let page = 0, items = [], query = '', timer, revision = 0, loading = false
  async function load() {
    const ticket = revision
    loading = true
    render({ items, loading, error: '' })
    try {
      const next = await fetchPage(query, page + 1)
      if (ticket !== revision) return
      items = [...items, ...next]
      page++
      loading = false
      render({ items, loading, error: '' })
    } catch (e) {
      if (ticket !== revision) return
      loading = false
      render({ items, loading, error: e.message })
    }
  }
  return {
    search(text) {
      if (query === text) return
      query = text
      revision++
      page = 0
      items = []
      clearTimeout(timer)
      timer = setTimeout(load, wait)
    },
    more() { if (!loading && page) return load() },
    dispose() { clearTimeout(timer); revision++ }
  }
}
