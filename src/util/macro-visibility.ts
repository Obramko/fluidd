import type { PrinterStatus } from '@/store/printer/types'

export type MacroHideOptions = {
  hideWhilePrinting?: boolean
  hideWhilePaused?: boolean
  hideWhileStandby?: boolean
}

/** If a macro or a category is hidden in the current state of the printer. */
export const isHiddenInState = (options: MacroHideOptions, state: PrinterStatus): boolean => {
  switch (state) {
    case 'printing':
      return options.hideWhilePrinting ?? false
    case 'paused':
      return options.hideWhilePaused ?? false
    case 'ready':
    case 'idle':
      return options.hideWhileStandby ?? false
    default:
      return false
  }
}
