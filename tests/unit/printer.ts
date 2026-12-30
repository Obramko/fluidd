// Types that the app declares outside the specs, for the code behind the store
/// <reference lib="WebWorker" />
/// <reference types="qr-scanner" />
import '@/plugins/colorSet'
import store from '@/store'

const defaultSettings = { ...store.state.config.uiSettings.spoolman }

type PrintStartOptions = {
  idex?: boolean
  /** The spools of T0 and T1, or `undefined` for tool macros without `spool_id`. */
  spools?: (number | null)[]
  printer?: Record<string, unknown>
  file?: Record<string, unknown>
  /** Changes to Fluidd's settings for Spoolman. */
  settings?: Record<string, unknown>
}

const spool = (id: number, material: string, remaining_weight: number) => ({
  id,
  registered: '2026-01-01T00:00:00Z',
  archived: false,
  initial_weight: 1000,
  remaining_weight,
  // 1 g is 1 mm, which keeps the numbers in the specs simple
  remaining_length: remaining_weight,
  used_weight: 1000 - remaining_weight,
  filament: {
    id,
    registered: '2026-01-01T00:00:00Z',
    name: `Filament ${id}`,
    material,
    density: 1.24,
    diameter: 1.75
  }
})

/**
 * Fills the store with a printer, three spools (1 and 2 are PLA with 700 g and
 * 100 g, 3 is PETG with 900 g) and the file `part.gcode`.
 */
export const setupPrinter = ({ idex, spools, printer, file, settings }: PrintStartOptions = {}) => {
  for (const module of ['printer', 'spoolman', 'files', 'mmu', 'afc'] as const) {
    store.commit(`${module}/setReset`)
  }

  store.commit('server/setServerInfo', { registered_directories: ['gcodes'] })

  for (const [key, value] of Object.entries({ ...defaultSettings, ...settings })) {
    store.commit('config/setSaveByPath', { path: `uiSettings.spoolman.${key}`, value })
  }

  store.commit('spoolman/setConnected', true)
  store.commit('spoolman/setSpools', [
    spool(1, 'PLA', 700),
    spool(2, 'PLA', 100),
    spool(3, 'PETG', 900)
  ])

  const state: Record<string, unknown> = {
    toolhead: { extruder: 'extruder' },
    extruder: {},
    extruder1: {},
    configfile: { settings: {}, config: { save_variables: {} } },
    'gcode_macro T0': spools ? { spool_id: spools[0] } : {},
    'gcode_macro T1': spools ? { spool_id: spools[1] } : {},
    ...(idex ? { dual_carriage: { carriage_0: 'PRIMARY', carriage_1: 'INACTIVE' } } : {}),
    ...printer
  }

  for (const [key, payload] of Object.entries(state)) {
    store.commit('printer/setSocketNotify', { [key]: payload })
  }

  store.commit('files/setServerFilesGetDirectory', {
    path: 'gcodes',
    content: {
      files: [
        {
          filename: 'part.gcode',
          modified: 0,
          size: 1,
          permissions: 'rw',
          filament_type: 'PLA;PLA',
          filament_total: 50,
          filament_weight_total: 50,
          ...file
        }
      ],
      dirs: []
    }
  })
}
