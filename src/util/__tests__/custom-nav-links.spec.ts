import { getPrinterBaseUrl, parseCustomNavLinks } from '../custom-nav-links'

describe('getPrinterBaseUrl', () => {
  it.each([
    ['http://printer.local', 'http://printer.local/#/', 'http://printer.local'],
    ['http://printer.local:7125', 'http://printer.local/', 'http://printer.local'],
    ['http://printer.local:7125', 'http://printer.local:8080/', 'http://printer.local:8080'],
    ['http://other.local:7125', 'http://printer.local/', 'http://other.local'],
    ['https://other.local:7130', 'http://printer.local/', 'https://other.local'],
    ['http://other.local:8080', 'http://printer.local/', 'http://other.local:8080'],
    ['', 'http://printer.local/', 'http://printer.local']
  ])('for the API at "%s" and the page at "%s" is "%s"', (apiUrl, pageUrl, expected) => {
    expect(getPrinterBaseUrl(apiUrl, pageUrl)).toBe(expected)
  })
})

describe('parseCustomNavLinks', () => {
  const base = 'http://printer.local'

  it('sorts by position and resolves the address', () => {
    const links = parseCustomNavLinks(
      [
        {
          title: 'B',
          href: '/configure/calibration',
          target: '',
          position: 103,
          icon: 'M1 2l3-4z'
        },
        { title: 'A', href: 'https://example.com/a', target: '_blank', position: 101 }
      ],
      base
    )

    expect(links).toEqual([
      { title: 'A', href: 'https://example.com/a', newTab: true, icon: undefined },
      { title: 'B', href: `${base}/configure/calibration`, newTab: false, icon: 'M1 2l3-4z' }
    ])
  })

  it.each(['javascript:alert(1)', ' javascript:alert(1)', 'data:text/html,x', 'http://', 5, null])(
    'leaves out the address %o',
    href => {
      expect(parseCustomNavLinks([{ title: 'A', href }], base)).toEqual([])
    }
  )

  it('leaves out an icon that is not an SVG path', () => {
    const [link] = parseCustomNavLinks([{ title: 'A', href: '/a', icon: 'M0<script>' }], base)

    expect(link.icon).toBeUndefined()
  })

  it.each([null, 'text', {}, [null, 1, 'a', {}]])('returns nothing for %o', content => {
    expect(parseCustomNavLinks(content, base)).toEqual([])
  })
})
