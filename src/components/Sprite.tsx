import { hasServiceArt, ServiceArt } from './ServiceArt'
const sprites: Record<string, string[]> = {
  'shipping-rates': [
    '       oo',
    '    ooo++oo',
    ' ooo+++++**oo',
    'o++***+**++++o',
    '+**+++*++++**v',
    '***++oo+***vvv',
    'o++**++**vvvvv',
    'o+++*+oovvvvvv',
    'o++o++oovvvvvv',
    'o+++++oovvvvvv',
    'o+**++oovvvvvo',
    ' oo**+oovvooo',
    '   oo+oooo',
    '     ooo',
  ],
  'shopping-cart': [
    '+++',
    '  +',
    '  + **********',
    '  +*++*++*++*v',
    '  +*++*++*++*v',
    '   *++*++*++v',
    '   *++*++*++v',
    '   +vvvvvvvvv',
    '   +',
    '   +++++++++',
    '    **    **',
    '   *++v  *++v',
    '    vv    vv',
  ],
  'orders-api': [
    '  **********',
    ' *++++++++++v',
    ' *++**++++++v',
    ' *++++++++++v',
    '  vvvvvvvvvv',
    '',
    '  **********',
    ' *++++++++++v',
    ' *++**++++++v',
    ' *++++++++++v',
    '  vvvvvvvvvv',
    '      ++',
    '  ++++++++++',
  ],
  'product-search': [
    '   *****',
    ' **+++++**',
    ' *+*vvvv+*',
    '*+*      +*',
    '*+*      +*',
    '*+       +*',
    '*+       +*',
    ' *+     +*',
    ' *++   ++*',
    '  *******++',
    '         v++',
    '          v++',
    '           v++',
    '            vv',
  ],
  bot: [
    '     ++',
    '      +',
    '  ********',
    ' *++++++++*',
    ' *+      +*',
    '++  *  *  ++',
    '++  *  *  ++',
    ' *+      +*',
    ' *++++++++*',
    '  vvvvvvvv',
    '   ++  ++',
  ],
}
export function Sprite({ name }: { name: string }) {
  if (hasServiceArt(name)) return <ServiceArt name={name} className="sprite" />
  const pixels = sprites[name] || sprites.bot
  return (
    <svg aria-hidden className={'sprite sprite-' + name} viewBox="0 0 14 14" shapeRendering="crispEdges">
      {['*', '+', 'v', 'o'].map((c, i) => (
        <path
          key={c}
          fill={['var(--shine)', 'currentColor', 'var(--shade)', 'var(--tone)'][i]}
          d={pixels
            .map((row, y) =>
              [...row].map((p, x) => (p === c ? 'M' + x + ' ' + y + 'h1v1h-1z' : '')).join(''),
            )
            .join('')}
        />
      ))}
    </svg>
  )
}
