import type { ActionTree } from 'vuex'
import { SocketActions } from '@/api/socketActions'
import { Globals } from '@/globals'
import type { RootState } from '../types'
import type { FilamentProfile, FilamentProfilesState } from './types'

const save = (state: FilamentProfilesState) =>
  SocketActions.serverDatabasePostItem(
    Globals.MOONRAKER_DB.fluidd.ROOTS.filamentProfiles.name + '.filamentProfiles',
    state.filamentProfiles
  )

export const actions = {
  async reset({ commit }) {
    commit('setReset')
  },

  initFilamentProfiles({ commit }, payload: Partial<FilamentProfilesState>) {
    commit('setInitFilamentProfiles', payload)
  },

  saveFilamentProfile({ commit, state }, profile: FilamentProfile) {
    commit('setFilamentProfile', profile)
    save(state)
  },

  removeFilamentProfile({ commit, state }, profile: FilamentProfile) {
    commit('setRemoveFilamentProfile', profile)
    save(state)
  }
} satisfies ActionTree<FilamentProfilesState, RootState>
