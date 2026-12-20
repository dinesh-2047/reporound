// Also bundled into checks.mjs for the standalone terminal and repository export.
/** @typedef {{name:string,input:string,expected:unknown}} PracticeCase */
/**
 * @param {string | undefined} text
 * @param {PracticeCase[]} originals
 * @returns {{cases:PracticeCase[], custom:PracticeCase[], error:string}}
 */
export function parseCases(text, originals) {
  try {
    if (text === undefined) throw Error('File missing. Restore it to add cases.')
    if (text.length > 100000) throw Error('Keep the file under 100,000 characters.')
    const cases = JSON.parse(text)
    if (!Array.isArray(cases)) throw Error('Use a JSON array of test cases.')
    const names = new Set()
    const baseline = new Map(originals.map((t) => [t.name, t]))
    const custom = []
    for (const [index, t] of cases.entries()) {
      const label = 'Case ' + (index + 1)
      if (!t || typeof t.name !== 'string' || !t.name.trim() || t.name.length > 500)
        throw Error(label + ' needs a name of 1–500 characters.')
      if (names.has(t.name.trim())) throw Error(label + ' needs a unique name.')
      names.add(t.name.trim())
      if (typeof t.input !== 'string' || !t.input.trim() || t.input.length > 6000)
        throw Error(label + ' needs an input expression of 1–6,000 characters.')
      if (!Object.hasOwn(t, 'expected')) throw Error(label + ' needs an expected JSON value.')
      const original = baseline.get(t.name)
      if (
        !original ||
        original.input !== t.input ||
        JSON.stringify(original.expected) !== JSON.stringify(t.expected)
      )
        custom.push(t)
    }
    return { cases, custom, error: '' }
  } catch (e) {
    return { cases: [], custom: [], error: e instanceof Error ? e.message : 'Invalid JSON' }
  }
}
