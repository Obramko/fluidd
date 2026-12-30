<template>
  <app-btn-toolhead-move
    :color="leveling.applied ? undefined : 'primary'"
    :loading="hasWait(leveling.wait)"
    :disabled="!klippyReady || printerPrinting || !allHomed"
    :tooltip="leveling.command"
    :aria-label="leveling.command"
    icon="$level"
    @click="sendGcode(leveling.command, leveling.wait)"
  />
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import StateMixin from '@/mixins/state'
import ToolheadMixin from '@/mixins/toolhead'

@Component({})
export default class ToolheadControlLevel extends Mixins(StateMixin, ToolheadMixin) {
  get leveling() {
    return this.printerSupportsQuadGantryLevel
      ? {
          command: 'QUAD_GANTRY_LEVEL',
          wait: this.$waits.onQGL,
          applied: this.quadGantryLevelApplied
        }
      : {
          command: 'Z_TILT_ADJUST',
          wait: this.$waits.onZTilt,
          applied: this.zTiltApplied
        }
  }
}
</script>
