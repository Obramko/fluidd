import type { Extruder } from '@/store/printer/types'
import { getDrivenExtruders, getExtrudeScripts, getIdexMode, isExtruderReady } from '../idex'

const extruder = (key: string, state: Partial<Extruder> = {}): Extruder => ({
  key,
  config: {} as Klipper.ExtruderSettings,
  min_extrude_temp: 170,
  disconnected: false,
  temperature: 25,
  target: 0,
  power: 0,
  can_extrude: false,
  pressure_advance: 0,
  smooth_time: 0.04,
  motion_queue: key,
  ...state
})

describe('getIdexMode', () => {
  it('is undefined without a dual carriage', () => {
    expect(getIdexMode(undefined)).toBeUndefined()
  })

  it.each([
    [{ carriage_0: 'PRIMARY', carriage_1: 'INACTIVE' }, 'single'],
    [{ carriage_0: 'INACTIVE', carriage_1: 'PRIMARY' }, 'single'],
    [{ carriage_0: 'PRIMARY', carriage_1: 'COPY' }, 'copy'],
    [{ carriage_0: 'PRIMARY', carriage_1: 'MIRROR' }, 'mirror'],
    [{ carriages: { x: 'PRIMARY', dual_carriage: 'INACTIVE' } }, 'single'],
    [{ carriages: { x: 'PRIMARY', dual_carriage: 'COPY' } }, 'copy'],
    [{ carriages: { x: 'MIRROR', dual_carriage: 'PRIMARY' } }, 'mirror']
  ] as [Klipper.DualCarriageState, string][])('reads %o as %s', (state, expected) => {
    expect(getIdexMode(state)).toBe(expected)
  })
})

describe('getDrivenExtruders', () => {
  const keys = (extruders: Extruder[]) => extruders.map(({ key }) => key)

  it('is empty without an active extruder', () => {
    expect(getDrivenExtruders(undefined, [extruder('extruder')])).toEqual([])
  })

  it('is only the active extruder when nothing is synced to it', () => {
    const [t0, t1] = [extruder('extruder'), extruder('extruder1')]

    expect(keys(getDrivenExtruders(t1, [t0, t1]))).toEqual(['extruder1'])
  })

  it('includes extruders synced to the active one', () => {
    const t0 = extruder('extruder')
    const t1 = extruder('extruder1', { motion_queue: 'extruder' })

    expect(keys(getDrivenExtruders(t0, [t0, t1]))).toEqual(['extruder', 'extruder1'])
  })

  it('leaves out extruders with their motion queue turned off', () => {
    const t0 = extruder('extruder')
    const t1 = extruder('extruder1', { motion_queue: null })

    expect(keys(getDrivenExtruders(t0, [t0, t1]))).toEqual(['extruder'])
  })
})

describe('isExtruderReady', () => {
  it('trusts can_extrude from Klipper', () => {
    expect(isExtruderReady(extruder('extruder', { can_extrude: true }))).toBe(true)
    expect(isExtruderReady(extruder('extruder', { can_extrude: false, temperature: 250 }))).toBe(
      false
    )
  })

  it('compares temperatures when Klipper does not report can_extrude', () => {
    const cold = extruder('extruder', { temperature: 169 })
    const hot = extruder('extruder', { temperature: 170 })

    for (const e of [cold, hot]) {
      Reflect.deleteProperty(e, 'can_extrude')
    }

    expect(isExtruderReady(cold)).toBe(false)
    expect(isExtruderReady(hot)).toBe(true)
  })
})

describe('getExtrudeScripts', () => {
  it('extrudes in one script with the active extruder', () => {
    expect(getExtrudeScripts('extruder', 'extruder', 10, 5)).toEqual([
      'SAVE_GCODE_STATE NAME=_ui_extruder\nM83\nG1 E10 F300\nRESTORE_GCODE_STATE NAME=_ui_extruder'
    ])
  })

  it('puts the active extruder back in a script of its own', () => {
    expect(getExtrudeScripts('extruder1', 'extruder', -10, 5)).toEqual([
      'SAVE_GCODE_STATE NAME=_ui_extruder\nACTIVATE_EXTRUDER EXTRUDER=extruder1\nM83\nG1 E-10 F300',
      'ACTIVATE_EXTRUDER EXTRUDER=extruder\nRESTORE_GCODE_STATE NAME=_ui_extruder'
    ])
  })
})
