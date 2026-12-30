/**
 * @vitest-environment jsdom
 */
import Vue from 'vue'
import VueRouter from 'vue-router'
import { setupPrinter } from '@/../tests/unit/printer'
import { SocketActions } from '@/api/socketActions'
import { FiltersPlugin } from '@/plugins/filters'
import i18n from '@/plugins/i18n'
import vuetify from '@/plugins/vuetify'
import store from '@/store'
import IdexSpoolDialog from '../IdexSpoolDialog.vue'

Vue.use(FiltersPlugin)
Vue.use(VueRouter)

describe('IdexSpoolDialog', () => {
  let root: Vue
  let calls: string[]

  const router = new VueRouter({ routes: [{ path: '/', name: 'home' }] })

  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
  const text = () => dialog()?.textContent?.replace(/\s+/g, ' ') ?? ''
  const rows = () => [...document.querySelectorAll<HTMLElement>('.idex-spool-dialog__toolhead')]
  const warnings = () => rows().map(row => row.querySelectorAll('.v-alert').length)

  const button = (label: string, parent: ParentNode = document) =>
    [...parent.querySelectorAll<HTMLButtonElement>('button')].find(
      element => element.textContent?.trim() === label
    )

  const flush = () =>
    new Promise<void>(resolve => {
      setTimeout(resolve)
    })

  const open = async (options: Parameters<typeof setupPrinter>[0]) => {
    setupPrinter({ idex: true, ...options })
    root = new Vue({
      i18n,
      router,
      store,
      vuetify,
      render: h => h(IdexSpoolDialog)
    }).$mount('#root')
    store.commit('spoolman/setIdexDialogState', { show: true, filename: 'part.gcode' })
    await flush()
  }

  /** What the dialog for one spool leaves in the store. */
  const choose = async (toolhead: number, spoolId?: number) => {
    button('Change', rows()[toolhead])?.click()
    await flush()
    store.commit('spoolman/setDialogState', { show: false, selectedSpoolId: spoolId })
    await flush()
  }

  const print = async (label = 'Print') => {
    button(label)?.click()
    await flush()
  }

  const isOpen = () => store.state.spoolman.idexDialog.show

  beforeEach(() => {
    document.body.innerHTML = '<div data-app="true"><div id="root"></div></div>'
    calls = []

    vi.spyOn(SocketActions, 'printerGcodeScript').mockImplementation(async script => {
      calls.push(script)
      return 'ok'
    })
    vi.spyOn(SocketActions, 'serverSpoolmanPostSpoolId').mockImplementation(async id => {
      calls.push(`active ${id}`)
      return { spool_id: id ?? null }
    })
    vi.spyOn(SocketActions, 'printerPrintStart').mockImplementation(async file => {
      calls.push(`start ${file}`)
      return 'ok'
    })
  })

  afterEach(() => {
    root.$destroy()
    vi.restoreAllMocks()
  })

  it('shows the spools of the tool macros', async () => {
    await open({ spools: [1, 3], file: { filament_type: 'PLA;PETG' } })

    expect(rows()).toHaveLength(2)
    expect(rows()[0].textContent).toContain('Filament 1')
    expect(rows()[1].textContent).toContain('Filament 3')
    expect(warnings()).toEqual([0, 0])
    expect(text()).toContain('part.gcode')
  })

  it('starts the print without touching the macros when nothing changed', async () => {
    await open({ spools: [1, 1] })
    store.commit('spoolman/setActiveSpool', 1)
    await print()

    expect(calls).toEqual(['start part.gcode'])
    expect(isOpen()).toBe(false)
  })

  it('opens the dialog for one spool for the toolhead', async () => {
    await open({ spools: [1, 3] })
    button('Change', rows()[1])?.click()

    expect(store.state.spoolman.dialog).toEqual({
      show: true,
      spoolSelectionOnly: true,
      targetMacro: 'T1',
      selectedSpoolId: 3
    })
  })

  it('writes a changed spool before the print starts', async () => {
    await open({ spools: [1, 1] })
    store.commit('spoolman/setActiveSpool', 1)
    await choose(1, 3)

    expect(rows()[1].textContent).toContain('Filament 3')
    expect(calls).toEqual([])

    await print('Print anyway')

    expect(calls).toEqual([
      'SET_GCODE_VARIABLE MACRO=T1 VARIABLE=spool_id VALUE=3\n' +
        'SAVE_VARIABLE VARIABLE=t1__spool_id VALUE=3',
      'start part.gcode'
    ])
  })

  it.each([
    ['extruder', 1],
    ['extruder1', 2]
  ])('makes the spool of the active %s the active one', async (extruder, spoolId) => {
    await open({ spools: [1, 2], printer: { toolhead: { extruder } } })
    await print()

    expect(calls).toEqual([`active ${spoolId}`, 'start part.gcode'])
  })

  it('clears the active spool when the active toolhead has none', async () => {
    await open({ spools: [null, 1] })
    store.commit('spoolman/setActiveSpool', 1)
    await print('Print anyway')

    expect(calls).toEqual(['active undefined', 'start part.gcode'])
  })

  it('takes a spool off a toolhead', async () => {
    await open({ spools: [1, 1] })
    await choose(1, undefined)

    expect(rows()[1].textContent).toContain('No spool')
  })

  it('keeps the spool when the selection is cancelled', async () => {
    await open({ spools: [1, 3] })
    button('Change', rows()[0])?.click()
    await flush()
    store.commit('spoolman/setDialogState', { ...store.state.spoolman.dialog, show: false })
    await flush()

    expect(rows()[0].textContent).toContain('Filament 1')
  })

  it('writes nothing when the spool chosen is the one that is already set', async () => {
    await open({ spools: [1, 1] })
    store.commit('spoolman/setActiveSpool', 1)
    await choose(1, 1)
    await print()

    expect(calls).toEqual(['start part.gcode'])
  })

  it('forgets the changes when it is cancelled', async () => {
    await open({ spools: [1, 1] })
    await choose(1, 3)
    button('Cancel')?.click()
    await flush()

    expect(isOpen()).toBe(false)
    expect(calls).toEqual([])

    store.commit('spoolman/setIdexDialogState', { show: true, filename: 'part.gcode' })
    await flush()

    expect(rows()[1].textContent).toContain('Filament 1')
  })

  it.each(['printerGcodeScript', 'serverSpoolmanPostSpoolId'] as const)(
    'does not start the print when %s fails',
    async action => {
      await open({ spools: [1, 1] })
      await choose(0, 3)
      vi.mocked(SocketActions[action]).mockRejectedValue(new Error('no'))
      await print('Print anyway')

      expect(calls).not.toContain('start part.gcode')
      expect(isOpen()).toBe(true)
      expect(button('Print anyway')?.disabled).toBe(false)
    }
  )

  it('stays open when the print does not start', async () => {
    await open({ spools: [1, 1] })
    vi.mocked(SocketActions.printerPrintStart).mockRejectedValue(new Error('no'))
    await print()

    expect(isOpen()).toBe(true)
  })

  it('warns in the row of the toolhead', async () => {
    await open({ spools: [1, 3] })

    expect(warnings()).toEqual([0, 1])
    expect(rows()[1].textContent).toContain('PETG')
    expect(button('Print')).toBeUndefined()
    expect(button('Print anyway')).toBeDefined()
  })

  it('compares both toolheads with the first type in copy mode', async () => {
    await open({
      spools: [1, 2],
      printer: { dual_carriage: { carriage_0: 'PRIMARY', carriage_1: 'COPY' } },
      file: { filament_type: 'PLA;PETG', filament_total: 150, filament_weight_total: 150 }
    })

    expect(warnings()).toEqual([0, 1])
    expect(rows()[1].textContent).toContain('100.00 g left, the whole print needs 150.00 g')
    expect(text()).toContain('150.00 g for each toolhead')
  })

  it('swaps the types of remapped toolheads', async () => {
    await open({
      spools: [3, 1],
      printer: { 'gcode_macro _IDEX_REMAP_TOOLHEADS': { enabled: true } },
      file: { filament_type: 'PLA;PETG' }
    })

    expect(warnings()).toEqual([0, 0])
  })

  it('warns when the file does not say how much filament it needs', async () => {
    await open({ spools: [1, 1], file: { filament_total: undefined } })

    expect(warnings()).toEqual([0, 0])
    expect(text()).toContain('It is unknown how much filament')
    expect(button('Print anyway')).toBeDefined()
  })

  it('leaves out the warnings that are switched off', async () => {
    await open({
      spools: [3, 2],
      file: { filament_total: 150 },
      settings: { warnOnFilamentTypeMismatch: false, warnOnNotEnoughFilament: false }
    })

    expect(warnings()).toEqual([0, 0])
    expect(button('Print')).toBeDefined()
  })
})
