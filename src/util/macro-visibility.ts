import type { PrinterStatus } from '@/store/printer/types'

export type MacroHideOptions = {
  hideWhilePrinting?: boolean
  hideWhilePaused?: boolean
  hideWhileStandby?: boolean
}

/**
 * If a macro or a category is hidden in the current state of the printer.
 * Everything but a running or paused print counts as standby.
 */
export const isHiddenInState = (options: MacroHideOptions, state: PrinterStatus): boolean => {
  switch (state) {
    case 'printing':
      return options.hideWhilePrinting ?? false
    case 'paused':
      return options.hideWhilePaused ?? false
    default:
      return options.hideWhileStandby ?? false
  }
}
