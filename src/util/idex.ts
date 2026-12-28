export type IdexMode = 'single' | 'copy' | 'mirror'

/**
 * Returns the current mode of a printer with two independent X carriages,
 * or `undefined` when the printer has no `[dual_carriage]`.
 */
export const getIdexMode = (dualCarriage?: Klipper.DualCarriageState): IdexMode | undefined => {
  if (!dualCarriage) {
    return undefined
  }

  const { carriage_0, carriage_1, carriages } = dualCarriage
  const modes = new Set([carriage_0, carriage_1, ...Object.values(carriages ?? {})])

  if (modes.has('COPY')) {
    return 'copy'
  }

  if (modes.has('MIRROR')) {
    return 'mirror'
  }

  return 'single'
}
