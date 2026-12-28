import { getIdexMode } from '../idex'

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
