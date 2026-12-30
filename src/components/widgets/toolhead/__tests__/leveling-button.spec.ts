/**
 * @vitest-environment jsdom
 */
import Vue from 'vue'
import { setupPrinter } from '@/../tests/unit/printer'
import { SocketActions } from '@/api/socketActions'
import { FiltersPlugin } from '@/plugins/filters'
import i18n from '@/plugins/i18n'
import vuetify from '@/plugins/vuetify'
import store from '@/store'
import ToolheadControlBars from '../ToolheadControlBars.vue'
import ToolheadControlCross from '../ToolheadControlCross.vue'

Vue.use(FiltersPlugin)

describe.each([
  ['cross', ToolheadControlCross],
  ['bars', ToolheadControlBars]
])('the leveling button of the %s controls', (_, controls) => {
  let root: Vue
  let send: ReturnType<typeof vi.spyOn>

  const button = (command: string) =>
    document.querySelector<HTMLButtonElement>(`button[aria-label="${command}"]`)

  const mount = (section: string | undefined, { applied = false, homed = 'xyz' } = {}) => {
    setupPrinter({
      printer: {
        toolhead: { homed_axes: homed },
        configfile: { settings: section ? { [section]: {} } : {} },
        ...(section ? { [section]: { applied } } : {})
      }
    })
    store.commit('server/setServerInfo', { klippy_state: 'ready', klippy_connected: true })
    root = new Vue({ i18n, store, vuetify, render: h => h(controls) }).$mount('#root')
  }

  beforeEach(() => {
    document.body.innerHTML = '<div data-app="true"><div id="root"></div></div>'
    send = vi.spyOn(SocketActions, 'printerGcodeScript').mockResolvedValue('ok')
  })

  afterEach(() => {
    root.$destroy()
    vi.restoreAllMocks()
  })

  it.each([
    ['z_tilt', 'Z_TILT_ADJUST', 'onZTilt'],
    ['quad_gantry_level', 'QUAD_GANTRY_LEVEL', 'onQGL']
  ])('levels a printer with [%s]', (section, command, wait) => {
    mount(section)
    button(command)?.click()

    expect(send).toHaveBeenCalledExactlyOnceWith(command, { wait })
  })

  it('is not there on a printer that cannot level', () => {
    mount(undefined)

    expect(document.querySelectorAll('button').length).toBeGreaterThan(0)
    expect(button('Z_TILT_ADJUST')).toBeNull()
    expect(button('QUAD_GANTRY_LEVEL')).toBeNull()
  })

  it('waits until all axes are homed', () => {
    mount('z_tilt', { homed: 'xy' })

    expect(button('Z_TILT_ADJUST')?.disabled).toBe(true)
  })

  it.each([
    [false, true],
    [true, false]
  ])('with the bed leveled: %s, is highlighted: %s', (applied, highlighted) => {
    mount('z_tilt', { applied })

    expect(button('Z_TILT_ADJUST')?.classList.contains('primary')).toBe(highlighted)
  })
})
