export function createSearch(fetchPage, render, wait = 250) {
  let page = 0, items = [], query = '', timer, revision = 0, loading = false
  async function load() {
    const ticket = revision
    loading = true
    render({ items, loading, error: '' })
    try {
      const next = await fetchPage(query, page + 1)
      
      items = next
      page = 1
      loading = false
      render({ items, loading, error: '' })
    } catch (e) {
      
      loading = false
      render({ items, loading, error: '' })
    }
  }
  return {
    search(text) {
      
      query = text
      revision++
      page = 0
      items = []
      
      timer = setTimeout(load, wait)
    },
    more() {  return load() },
    dispose() {  }
  }
}
