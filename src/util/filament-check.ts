export type ToolFilament = {
  type?: string
  name?: string
}

export type FilamentMismatch = {
  tool: number
  expected: string
  loaded: string
}

type FileFilaments = {
  filament_type?: string[]
  referenced_tools?: number[]
}

/** RatOS stores `unknown` for a filament that was loaded without a name. */
export const isKnown = (type: unknown): type is string =>
  typeof type === 'string' && type !== '' && !/^unknown$/i.test(type)

const isSameType = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Compares the filament types a file was sliced for with the ones loaded in the
 * tools. A tool with an unknown filament raises no alarm.
 *
 * Older versions of Moonraker don't report `referenced_tools`. Then the
 * position in the list is the tool, including filaments the file doesn't use.
 */
export const getFilamentMismatches = (
  file: FileFilaments,
  tools: ToolFilament[]
): FilamentMismatch[] => {
  const types = file.filament_type ?? []
  const usedTools = file.referenced_tools?.length ? file.referenced_tools : [...types.keys()]

  return usedTools.flatMap(tool => {
    const expected = types[tool]
    const loaded = tools[tool]?.type

    return isKnown(expected) && isKnown(loaded) && !isSameType(expected, loaded)
      ? [{ tool, expected, loaded }]
      : []
  })
}

/**
 * RatOS puts the name of a filament into quoted parameters and variables of its
 * macros, where these characters would end the value or start a comment.
 */
export const sanitizeFilamentText = (text: string) =>
  text
    .replace(/["'\\;#{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
