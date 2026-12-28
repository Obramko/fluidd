import type { Extruder } from '@/store/printer/types'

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

/**
 * Returns every extruder that moves when the active one is told to extrude:
 * the active extruder itself and those synced to its motion queue.
 */
export const getDrivenExtruders = (
  activeExtruder: Extruder | undefined,
  extruders: Extruder[]
): Extruder[] =>
  activeExtruder
    ? [
        activeExtruder,
        ...extruders.filter(
          ({ key, motion_queue }) =>
            key !== activeExtruder.key && motion_queue === activeExtruder.key
        )
      ]
    : []

export const isExtruderReady = (extruder: Extruder): boolean =>
  extruder.can_extrude ??
  (extruder.temperature >= 0 &&
    extruder.min_extrude_temp >= 0 &&
    extruder.temperature >= extruder.min_extrude_temp)
