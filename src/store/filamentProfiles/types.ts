export interface FilamentProfilesState {
  filamentProfiles: FilamentProfile[]
}

/**
 * The fields are those of the RatOS fork of Fluidd, so its profiles can be used.
 */
export interface FilamentProfile {
  id: number
  type: string
  name: string
  temp: number
  bed_temp?: number
  order?: number
  visible?: boolean
}
