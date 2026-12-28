import type { PrinterStatus } from '@/store/printer/types'
import { isHiddenInState } from '../macro-visibility'

describe('isHiddenInState', () => {
  const states: PrinterStatus[] = [
    'ready',
    'printing',
    'paused',
    'cancelled',
    'busy',
    'idle',
    'loading'
  ]
  const hiddenStates = (options: Parameters<typeof isHiddenInState>[0]) =>
    states.filter(state => isHiddenInState(options, state))

  it('hides nothing by default', () => {
    expect(hiddenStates({})).toEqual([])
  })

  it('hides while printing or paused only in that state', () => {
    expect(hiddenStates({ hideWhilePrinting: true })).toEqual(['printing'])
    expect(hiddenStates({ hideWhilePaused: true })).toEqual(['paused'])
  })

  it('hides in standby whenever no print is running or paused', () => {
    expect(hiddenStates({ hideWhileStandby: true })).toEqual([
      'ready',
      'cancelled',
      'busy',
      'idle',
      'loading'
    ])
  })
})
