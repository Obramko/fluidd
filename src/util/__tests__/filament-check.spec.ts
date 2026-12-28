import { getFilamentMismatches } from '../filament-check'

describe('getFilamentMismatches', () => {
  const white = { type: 'PLA', name: 'White' }
  const black = { type: 'PETG', name: 'Black' }

  it('accepts two matching filaments', () => {
    expect(getFilamentMismatches({ filament_name: ['White', 'Black'] }, [white, black])).toEqual([])
  })

  it('reports each tool with another filament', () => {
    expect(getFilamentMismatches({ filament_name: ['Red', 'Black'] }, [white, black])).toEqual([
      { tool: 0, expected: 'Red', loaded: 'White' }
    ])
  })

  it.each([[{}], [{ name: '' }], [{ name: 'unknown' }]])(
    'raises no alarm for the loaded filament %o',
    loaded => {
      expect(getFilamentMismatches({ filament_name: ['White'] }, [loaded])).toEqual([])
    }
  )
})
