export async function request<T>(op: string, data: object = {}): Promise<T> {
  const res = await fetch('/api/round', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, op }),
  })
  if (!res.ok) throw Error((await res.json().catch(() => ({}))).error || 'Request failed')
  return res.json()
}
