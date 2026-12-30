import {
  getExpectedFilaments,
  getSetSpoolScript,
  getSpoolWarnings,
  type ToolheadSpool
} from '../idex-spools'

const pla: ToolheadSpool = { spoolId: 1, material: 'PLA', remainingLength: 700 }
const lowPla: ToolheadSpool = { spoolId: 2, material: 'PLA', remainingLength: 100 }
const petg: ToolheadSpool = { spoolId: 3, material: 'PETG', remainingLength: 900 }

describe('getExpectedFilaments', () => {
  const file = { filament_type: ['PLA', 'PETG'] }

  it('gives each toolhead its own type', () => {
    expect(getExpectedFilaments(file, 'single')).toEqual(['PLA', 'PETG'])
  })

  it.each(['copy', 'mirror'] as const)('gives both toolheads the first type in %s mode', mode => {
    expect(getExpectedFilaments(file, mode)).toEqual(['PLA', 'PLA'])
  })

  it('swaps the types of remapped toolheads', () => {
    expect(getExpectedFilaments(file, 'single', true)).toEqual(['PETG', 'PLA'])
  })

  it('leaves out tools the file does not use when Moonraker knows them', () => {
    expect(getExpectedFilaments({ ...file, referenced_tools: [1] }, 'single')).toEqual([
      undefined,
      'PETG'
    ])
  })

  it('knows nothing without metadata', () => {
    expect(getExpectedFilaments(undefined, 'single')).toEqual([undefined, undefined])
  })
})

describe('getSpoolWarnings', () => {
  const print = { expected: ['PLA', 'PLA'], requiredLength: 128, mode: 'single' as const }

  it('is silent when both spools fit', () => {
    expect(getSpoolWarnings([pla, pla], print)).toEqual([[], []])
  })

  it('warns about the toolhead with another type', () => {
    expect(getSpoolWarnings([pla, petg], print)).toEqual([
      [],
      [{ type: 'mismatch', expected: 'PLA', loaded: 'PETG' }]
    ])
  })

  it('compares types without regard to case', () => {
    expect(getSpoolWarnings([{ ...pla, material: 'pla' }, pla], print)).toEqual([[], []])
  })

  it('uses the type RatOS stored when the spool has no material', () => {
    const spools = [
      { spoolId: 1, storedType: 'PETG', remainingLength: 700 },
      { ...pla, storedType: 'PETG' }
    ]

    expect(getSpoolWarnings(spools, print)).toEqual([
      [{ type: 'mismatch', expected: 'PLA', loaded: 'PETG' }],
      []
    ])
  })

  it('warns about a toolhead without a spool, and about its stored type', () => {
    expect(getSpoolWarnings([pla, { spoolId: null, storedType: 'PETG' }], print)).toEqual([
      [],
      [{ type: 'no-spool' }, { type: 'mismatch', expected: 'PLA', loaded: 'PETG' }]
    ])
  })

  it('warns about a spool Spoolman does not know', () => {
    expect(getSpoolWarnings([pla, { spoolId: 99, unknown: true }], print)).toEqual([
      [],
      [{ type: 'unknown-spool', id: 99 }]
    ])
  })

  it('compares each spool with the whole print', () => {
    expect(getSpoolWarnings([pla, lowPla], print)).toEqual([
      [],
      [{ type: 'not-enough', copies: 1 }]
    ])
  })

  it('warns when the spool would end up empty, as the dialog for one spool does', () => {
    expect(getSpoolWarnings([pla, lowPla], { ...print, requiredLength: 100 })[1]).toHaveLength(1)
    expect(getSpoolWarnings([pla, lowPla], { ...print, requiredLength: 99 })[1]).toHaveLength(0)
  })

  it.each(['copy', 'mirror'] as const)(
    'counts a spool on both toolheads twice in %s mode',
    mode => {
      const spool = { ...pla, remainingLength: 200 }

      expect(getSpoolWarnings([spool, spool], { ...print, mode })).toEqual([
        [{ type: 'not-enough', copies: 2 }],
        [{ type: 'not-enough', copies: 2 }]
      ])
      expect(getSpoolWarnings([spool, spool], print)).toEqual([[], []])
    }
  )

  it('does not count two missing spools as the same one', () => {
    const none = { spoolId: null }

    expect(getSpoolWarnings([none, none], { ...print, mode: 'copy' })).toEqual([
      [{ type: 'no-spool' }],
      [{ type: 'no-spool' }]
    ])
  })

  it('leaves out the checks that are switched off', () => {
    expect(getSpoolWarnings([petg, lowPla], { ...print, checkType: false })).toEqual([
      [],
      [{ type: 'not-enough', copies: 1 }]
    ])
    expect(getSpoolWarnings([petg, lowPla], { ...print, checkAmount: false })).toEqual([
      [{ type: 'mismatch', expected: 'PLA', loaded: 'PETG' }],
      []
    ])
  })

  it('does not guess when the amount or the rest of the spool is unknown', () => {
    expect(getSpoolWarnings([lowPla, pla], { ...print, requiredLength: undefined })).toEqual([
      [],
      []
    ])
    expect(getSpoolWarnings([{ spoolId: 1, material: 'PLA' }, pla], print)).toEqual([[], []])
  })
})

describe('getSetSpoolScript', () => {
  it('sets and saves the changed toolheads only', () => {
    expect(getSetSpoolScript({ 1: 12 }, true)).toBe(
      'SET_GCODE_VARIABLE MACRO=T1 VARIABLE=spool_id VALUE=12\n' +
        'SAVE_VARIABLE VARIABLE=t1__spool_id VALUE=12'
    )
  })

  it('clears a spool', () => {
    expect(getSetSpoolScript({ 0: null }, true)).toBe(
      'SET_GCODE_VARIABLE MACRO=T0 VARIABLE=spool_id VALUE=None\n' +
        'SAVE_VARIABLE VARIABLE=t0__spool_id VALUE=None'
    )
  })

  it('does not save without [save_variables]', () => {
    expect(getSetSpoolScript({ 0: 1, 1: 2 }, false)).toBe(
      'SET_GCODE_VARIABLE MACRO=T0 VARIABLE=spool_id VALUE=1\n' +
        'SET_GCODE_VARIABLE MACRO=T1 VARIABLE=spool_id VALUE=2'
    )
  })

  it('is empty when nothing changed', () => {
    expect(getSetSpoolScript({}, true)).toBe('')
  })
})
