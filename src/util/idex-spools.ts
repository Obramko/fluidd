import { getFilamentMismatches, isKnown } from '@/util/filament-check'
import type { IdexMode } from '@/util/idex'

export type ToolheadSpool = {
  spoolId: number | null
  /** The toolhead has a spool that Spoolman doesn't know. */
  unknown?: boolean
  material?: string
  /** The type RatOS stored when the filament was loaded. */
  storedType?: string
  remainingLength?: number
}

export type SpoolWarning =
  | { type: 'no-spool' }
  | { type: 'unknown-spool'; id: number }
  | { type: 'mismatch'; expected: string; loaded: string }
  | { type: 'not-enough'; copies: number }

type SpoolCheckOptions = {
  /** The filament type each toolhead needs. */
  expected: (string | undefined)[]
  /** The length of the whole print. Moonraker doesn't tell how much each tool uses. */
  requiredLength?: number
  mode: IdexMode
  checkType?: boolean
  checkAmount?: boolean
}

/**
 * Returns the filament type that T0 and T1 need for a file. In copy and mirror
 * mode both print what the file has for its first tool.
 */
export const getExpectedFilaments = (
  file: { filament_type?: string[]; referenced_tools?: number[] } | undefined,
  mode: IdexMode,
  remapped = false
): (string | undefined)[] => {
  const usedTools = file?.referenced_tools?.length ? file.referenced_tools : undefined

  return [0, 1].map(toolhead => {
    if (mode !== 'single') {
      return file?.filament_type?.[usedTools?.[0] ?? 0]
    }

    const tool = remapped ? 1 - toolhead : toolhead

    return usedTools?.includes(tool) === false ? undefined : file?.filament_type?.[tool]
  })
}

/**
 * Returns the warnings for each toolhead.
 */
export const getSpoolWarnings = (
  spools: ToolheadSpool[],
  { expected, requiredLength, mode, checkType = true, checkAmount = true }: SpoolCheckOptions
): SpoolWarning[][] => {
  const mismatches = checkType
    ? getFilamentMismatches(
        { filament_type: expected.map(type => type ?? '') },
        spools.map(({ material, storedType }) => ({
          type: isKnown(material) ? material : storedType
        }))
      )
    : []

  return spools.map(({ spoolId, unknown, remainingLength }, toolhead) => {
    const warnings: SpoolWarning[] = []

    if (spoolId == null) {
      warnings.push({ type: 'no-spool' })
    } else if (unknown) {
      warnings.push({ type: 'unknown-spool', id: spoolId })
    }

    for (const { tool, expected, loaded } of mismatches) {
      if (tool === toolhead) {
        warnings.push({ type: 'mismatch', expected, loaded })
      }
    }

    if (checkAmount && spoolId != null && requiredLength && remainingLength != null) {
      const copies = mode === 'single' ? 1 : spools.filter(x => x.spoolId === spoolId).length

      if (requiredLength * copies >= remainingLength) {
        warnings.push({ type: 'not-enough', copies })
      }
    }

    return warnings
  })
}

/**
 * Returns the script that puts spools on toolheads, as the dialog for a single
 * tool macro does it.
 */
export const getSetSpoolScript = (
  changes: Record<number, number | null>,
  supportsSaveVariables: boolean
): string =>
  Object.entries(changes)
    .flatMap(([toolhead, spoolId]) => {
      const value = spoolId ?? 'None'
      const command = `SET_GCODE_VARIABLE MACRO=T${toolhead} VARIABLE=spool_id VALUE=${value}`

      return supportsSaveVariables
        ? // persist the spool across restarts
          [command, `SAVE_VARIABLE VARIABLE=t${toolhead}__spool_id VALUE=${value}`]
        : [command]
    })
    .join('\n')
