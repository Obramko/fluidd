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
  filament_name?: string[]
  referenced_tools?: number[]
}

/** RatOS stores `unknown` for a filament that was loaded without a name. */
export const isKnown = (text: unknown): text is string =>
  typeof text === 'string' && text !== '' && !/^unknown$/i.test(text)

/**
 * Compares the filaments a file was sliced for with the ones loaded in the tools. A tool with an unknown filament raises no alarm.
 *
 * Older versions of Moonraker don't report `referenced_tools`. Then the
 * position in the list is the tool, including filaments the file doesn't use.
 */
export const getFilamentMismatches = (
  file: FileFilaments,
  tools: ToolFilament[]
): FilamentMismatch[] => {
  const names = file.filament_name ?? []
  const usedTools = file.referenced_tools?.length ? file.referenced_tools : [...names.keys()]

  return usedTools.flatMap(tool => {
    const expected = names[tool]
    const loaded = tools[tool]?.name

    return isKnown(expected) && isKnown(loaded) && expected !== loaded
      ? [{ tool, expected, loaded }]
      : []
  })
}
