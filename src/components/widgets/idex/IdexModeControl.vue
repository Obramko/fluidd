<template>
  <v-row v-if="buttons.length > 0">
    <v-col cols="12">
      <app-btn-group class="d-flex">
        <app-btn
          v-for="button in buttons"
          :key="button.command"
          min-width="10"
          class="px-0 flex-grow-1"
          :color="button.active ? 'primary' : undefined"
          :disabled="!klippyReady || printerPrinting || !allHomed || button.disabled"
          :loading="hasWait(`${$waits.onIdexMode}${button.command}`)"
          @click="sendGcode(button.command, `${$waits.onIdexMode}${button.command}`)"
        >
          {{ button.label }}
        </app-btn>
      </app-btn-group>
    </v-col>
  </v-row>
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import IdexMixin from '@/mixins/idex'
import StateMixin from '@/mixins/state'
import ToolheadMixin from '@/mixins/toolhead'
import type { GcodeCommands } from '@/store/printer/types'

type IdexButton = {
  command: string
  label: string
  active?: boolean
  disabled?: boolean
}

@Component({})
export default class IdexModeControl extends Mixins(StateMixin, ToolheadMixin, IdexMixin) {
  get buttons(): IdexButton[] {
    const availableCommands: GcodeCommands = this.$typedGetters['printer/getAvailableCommands']
    const mode = this.idexMode

    const modeButtons: IdexButton[] = [
      {
        command: 'IDEX_SINGLE',
        label: this.$t('app.ratos.idex.single').toString(),
        active: mode === 'single'
      },
      {
        command: 'IDEX_COPY',
        label: this.$t('app.ratos.idex.copy').toString(),
        active: mode === 'copy'
      },
      {
        command: 'IDEX_MIRROR',
        label: this.$t('app.ratos.idex.mirror').toString(),
        active: mode === 'mirror'
      }
    ]

    if (mode === undefined || modeButtons.some(button => !(button.command in availableCommands))) {
      return []
    }

    if ('IDEX_PARK' in availableCommands) {
      modeButtons.push({
        command: 'IDEX_PARK',
        label: this.$t('app.ratos.idex.park').toString(),
        disabled: mode !== 'single'
      })
    }

    return modeButtons
  }
}
</script>
