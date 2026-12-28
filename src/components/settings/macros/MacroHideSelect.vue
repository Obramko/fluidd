<template>
  <v-select
    v-model="selected"
    :items="items"
    :placeholder="$t('app.setting.label.none')"
    multiple
    filled
    dense
    hide-details
  />
</template>

<script lang="ts">
import { Component, Vue, VModel } from 'vue-property-decorator'
import type { MacroHideOptions } from '@/util/macro-visibility'

/**
 * Edits the states of the printer that hide a macro or a category.
 */
@Component({})
export default class MacroHideSelect extends Vue {
  @VModel({ type: Object, required: true })
  options!: MacroHideOptions

  get items(): { value: keyof MacroHideOptions; text: string }[] {
    return [
      { value: 'hideWhilePrinting', text: this.$t('app.ratos.macros.printing').toString() },
      { value: 'hideWhilePaused', text: this.$t('app.ratos.macros.paused').toString() },
      { value: 'hideWhileStandby', text: this.$t('app.ratos.macros.standby').toString() }
    ]
  }

  get selected(): (keyof MacroHideOptions)[] {
    return this.items.map(({ value }) => value).filter(key => this.options[key])
  }

  set selected(value: (keyof MacroHideOptions)[]) {
    this.options = {
      hideWhilePrinting: value.includes('hideWhilePrinting'),
      hideWhilePaused: value.includes('hideWhilePaused'),
      hideWhileStandby: value.includes('hideWhileStandby')
    }
  }
}
</script>
