import Vue from 'vue'
import type { MutationTree } from 'vuex'
import { createState } from './state'
import type { FilamentProfile, FilamentProfilesState } from './types'

export const mutations = {
  setReset(state) {
    Object.assign(state, createState())
  },

  setInitFilamentProfiles(state, payload: Partial<FilamentProfilesState>) {
    if (Array.isArray(payload?.filamentProfiles)) {
      state.filamentProfiles = payload.filamentProfiles
    }
  },

  setFilamentProfile(state, payload: FilamentProfile) {
    const index = state.filamentProfiles.findIndex(({ id }) => id === payload.id)

    if (index >= 0) {
      Vue.set(state.filamentProfiles, index, payload)
    } else {
      const ids = state.filamentProfiles.map(({ id }) => id)

      state.filamentProfiles.push({ ...payload, id: Math.max(0, ...ids) + 1 })
    }
  },

  setRemoveFilamentProfile(state, payload: FilamentProfile) {
    state.filamentProfiles = state.filamentProfiles.filter(({ id }) => id !== payload.id)
  }
} satisfies MutationTree<FilamentProfilesState>
