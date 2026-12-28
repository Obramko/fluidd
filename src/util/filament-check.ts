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
}

/** RatOS stores `unknown` for a filament that was loaded without a name. */
export const isKnown = (text: unknown): text is string =>
  typeof text === 'string' && text !== '' && !/^unknown$/i.test(text)

/** Compares the filaments a file was sliced for with the ones loaded. */
export const getFilamentMismatches = (
  file: FileFilaments,
  tools: ToolFilament[]
): FilamentMismatch[] => {
  const names = file.filament_name ?? []
  const loadedNames = tools.map(({ name }) => name).filter(isKnown)

  return names.length > 0
    ? loadedNames.flatMap((loaded, tool) =>
        loaded !== names[tool] ? [{ tool, expected: names[tool], loaded }] : []
      )
    : []
}
