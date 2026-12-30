/**
 * @vitest-environment jsdom
 */
import Vue from 'vue'
import VueRouter from 'vue-router'
import { setupPrinter } from '@/../tests/unit/printer'
import { SocketActions } from '@/api/socketActions'
import { FiltersPlugin } from '@/plugins/filters'
import i18n from '@/plugins/i18n'
import store from '@/store'
import type { AppFile } from '@/store/files/types'
import FileSystem from '../filesystem/FileSystem.vue'
import PrinterStatusCard from '../status/PrinterStatusCard.vue'

Vue.use(FiltersPlugin)
Vue.use(VueRouter)

const confirm = vi.fn(async () => true)
Vue.prototype.$confirm = confirm

const vm = { i18n, store, router: new VueRouter({ routes: [{ path: '/', name: 'home' }] }) }

/** The two places that start a print: the file list and Reprint in the status card. */
const starters: [string, () => Promise<void>][] = [
  [
    'the file list',
    () => {
      const list = new FileSystem({ ...vm, propsData: { roots: 'gcodes', name: 'test' } })
      list.currentRoot = 'gcodes'
      const file: AppFile = store.getters['files/getFile']('gcodes', 'part.gcode')

      return list.handlePrint({ ...file, path: '' })
    }
  ],
  ['the status card', () => new PrinterStatusCard(vm).handlePrint('part.gcode')]
]

describe.each(starters)('a print from %s', (_, print) => {
  let start: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    confirm.mockClear()
    start = vi.spyOn(SocketActions, 'printerPrintStart').mockResolvedValue('ok')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks for one spool without IDEX, even if the tools have spools', async () => {
    setupPrinter({ spools: [3, 3] })

    await print()

    expect(store.state.spoolman.dialog).toEqual({ show: true, filename: 'part.gcode' })
    expect(confirm).not.toHaveBeenCalled()
    expect(start).not.toHaveBeenCalled()
  })

  it('starts at once when the dialog is switched off', async () => {
    setupPrinter({ spools: [1, 1], settings: { autoSpoolSelectionDialog: false } })

    await print()

    expect(start).toHaveBeenCalledWith('part.gcode')
    expect(store.state.spoolman.dialog.show).toBe(false)
  })

  it.each([false, true])('opens the MMU dialog (IDEX: %s)', async idex => {
    setupPrinter({
      idex,
      spools: [3, 3],
      printer: { mmu: { enabled: true, gate: 0 } },
      file: { referenced_tools: [0, 1] }
    })

    await print()

    expect(store.state.mmu.dialog).toEqual({ show: true, filename: 'part.gcode' })
    expect(confirm).toHaveBeenCalledTimes(idex ? 1 : 0)
    expect(store.state.spoolman.dialog.show).toBe(false)
  })

  it.each([false, true])('opens the AFC dialog (IDEX: %s)', async idex => {
    setupPrinter({
      idex,
      spools: [3, 3],
      printer: { AFC: { lanes: [] } },
      file: { filament_weights: [10, 0] }
    })

    await print()

    expect(store.state.afc.dialog).toEqual({ show: true, filename: 'part.gcode' })
    expect(confirm).toHaveBeenCalledTimes(idex ? 1 : 0)
    expect(store.state.spoolman.dialog.show).toBe(false)
  })

  it('asks for one spool on IDEX when the tool macros have no spools', async () => {
    setupPrinter({ idex: true })

    await print()

    expect(store.state.spoolman.dialog).toEqual({ show: true, filename: 'part.gcode' })
  })
  it('asks for the spools of both toolheads on IDEX, and nothing else', async () => {
    setupPrinter({ idex: true, spools: [3, 3] })

    await print()

    expect(store.state.spoolman.idexDialog).toEqual({ show: true, filename: 'part.gcode' })
    expect(store.state.spoolman.dialog.show).toBe(false)
    expect(confirm).not.toHaveBeenCalled()
    expect(start).not.toHaveBeenCalled()
  })

  it('still compares the filaments on IDEX when the dialog is switched off', async () => {
    setupPrinter({ idex: true, spools: [3, 3], settings: { autoSpoolSelectionDialog: false } })
    confirm.mockResolvedValueOnce(false)

    await print()

    expect(confirm).toHaveBeenCalledTimes(1)
    expect(start).not.toHaveBeenCalled()
  })
})
