async function run(tests, source) {
  const rows = []
  for (const [name, expected, call] of tests) {
    const start = performance.now()
    let timeout, actual, error
    try {
      actual = await Promise.race([
        call(),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(Error('Test timeout')), 3500)
        }),
      ])
      if (JSON.stringify(actual) !== JSON.stringify(expected))
        error =
          'Expected ' +
          JSON.stringify(expected) +
          ' but received ' +
          String(JSON.stringify(actual)).slice(0, 500)
    } catch (e) {
      error = String(e).slice(0, 500)
    } finally {
      clearTimeout(timeout)
    }
    let output
    try {
      output = JSON.parse(JSON.stringify(actual).slice(0, 1500))
    } catch {
      output = String(actual).slice(0, 500)
    }
    rows.push({
      name,
      status: error ? 'failed' : 'passed',
      actual: output,
      error,
      duration: Math.round(performance.now() - start),
    })
    console.log(error ? 'FAIL' : 'PASS', name, error || '')
  }
  return rows
}

// Execute each expression as a separate module in the same sandbox as the exercise.
// A syntax error in one custom case should leave the other cases runnable.
async function runCustom(cases, m, source) {
  return run(
    cases.map(({ name, input, expected }) => [
      name,
      expected,
      async () => {
        const code = 'export default async (m, source) => (\n' + input + '\n)'
        const fn = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(code))
        return fn.default(m, source)
      },
    ]),
    source,
  )
}
