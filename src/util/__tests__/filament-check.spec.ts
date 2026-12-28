import { getFilamentMismatches, sanitizeFilamentText } from '../filament-check'

describe('getFilamentMismatches', () => {
  const pla = { type: 'PLA', name: 'White' }
  const petg = { type: 'PETG', name: 'Black' }

  it('accepts two matching filaments', () => {
    expect(getFilamentMismatches({ filament_type: ['PLA', 'petg'] }, [pla, petg])).toEqual([])
  })

  it('accepts another name for the same type', () => {
    const file = { filament_name: ['Generic PLA @V-Core'], filament_type: ['PLA'] }

    expect(getFilamentMismatches(file, [pla])).toEqual([])
  })

  it('reports each tool with another type', () => {
    expect(getFilamentMismatches({ filament_type: ['PETG', 'PETG'] }, [pla, petg])).toEqual([
      { tool: 0, expected: 'PETG', loaded: 'PLA' }
    ])
  })

  it('only looks at the tools the file uses when Moonraker knows them', () => {
    const file = { filament_type: ['PETG', 'PETG'], referenced_tools: [1] }

    expect(getFilamentMismatches(file, [pla, petg])).toEqual([])
  })

  it.each([[{}], [{ type: '' }], [{ type: 'unknown' }]])(
    'raises no alarm for the loaded filament %o',
    loaded => {
      expect(getFilamentMismatches({ filament_type: ['PLA'] }, [loaded])).toEqual([])
    }
  )

  it('raises no alarm without metadata or for a tool that does not exist', () => {
    expect(getFilamentMismatches({}, [pla])).toEqual([])
    expect(getFilamentMismatches({ filament_type: ['PLA', 'PLA', 'ABS'] }, [pla, pla])).toEqual([])
  })
})

describe('sanitizeFilamentText', () => {
  it('removes what would break the RatOS macros', () => {
    expect(sanitizeFilamentText(`Bob's "PLA"; #1 {x}`)).toBe('Bob s PLA 1 x')
  })

  it('keeps ordinary names', () => {
    expect(sanitizeFilamentText('Prusament PETG-CF (Grün) 1.75')).toBe(
      'Prusament PETG-CF (Grün) 1.75'
    )
  })
})
