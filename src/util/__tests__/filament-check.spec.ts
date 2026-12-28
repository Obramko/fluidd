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

  it('accepts a file with fewer filaments than are loaded', () => {
    expect(getFilamentMismatches({ filament_name: ['White'] }, [white, black])).toEqual([])
  })

  it('compares a tool with its own filament when another tool is empty', () => {
    expect(getFilamentMismatches({ filament_name: ['White', 'Black'] }, [{}, black])).toEqual([])
  })

  it('only looks at the tools the file uses when Moonraker knows them', () => {
    const file = { filament_name: ['Red', 'Black'], referenced_tools: [1] }

    expect(getFilamentMismatches(file, [white, black])).toEqual([])
  })

  it.each([[{}], [{ name: '' }], [{ name: 'unknown' }]])(
    'raises no alarm for the loaded filament %o',
    loaded => {
      expect(getFilamentMismatches({ filament_name: ['White'] }, [loaded])).toEqual([])
    }
  )
})
