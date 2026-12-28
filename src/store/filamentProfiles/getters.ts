import type { GetterTree } from 'vuex'
import type { RootState } from '../types'
import type { FilamentProfile, FilamentProfilesState } from './types'

export const getters = {
  getFilamentProfiles: (state): FilamentProfile[] =>
    [...state.filamentProfiles].sort(
      (a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)
    )
} satisfies GetterTree<FilamentProfilesState, RootState>
