import type { SpoolmanState } from './types'

export const createState = (): SpoolmanState => {
  return {
    info: null,
    spools: [],
    activeSpool: null,
    currency: null,
    connected: false,
    dialog: {
      show: false
    },
    idexDialog: {
      show: false
    },
    socket: null,
    socketDiagnostic: null
  }
}
