<template>
  <collapsable-card
    :title="$t('app.ratos.extruder.title')"
    icon="$printer3dNozzle"
    draggable
    layout-path="dashboard.extruder-card"
  >
    <v-card-text v-if="extruder">
      <app-btn-group class="d-flex mb-4">
        <app-btn
          v-for="(item, index) in extruders"
          :key="item.key"
          class="px-0 flex-grow-1"
          :color="item.key === extruder.key ? 'primary' : undefined"
          @click="selectedKey = item.key"
        >
          T{{ index }}
          <span class="ml-2 text-lowercase">{{ temperatures[item.key] }}</span>
        </app-btn>
      </app-btn-group>

      <app-named-text-field
        class="mb-4"
        :label="$t('app.ratos.extruder.label.target')"
        :value="extruder.target"
        :disabled="!klippyReady || extruder.disconnected"
        :rules="[
          $rules.required,
          $rules.numberValid,
          $rules.numberGreaterThanOrEqualOrZero(extruder.config.min_temp),
          $rules.numberLessThanOrEqualOrZero(extruder.config.max_temp)
        ]"
        type="number"
        suffix="°C"
        @submit="setTarget(+$event)"
      />

      <template v-if="!printerPrinting">
        <idex-extruder-moves :extruder-key="extruder.key" />

        <div
          v-if="idexMode !== 'single'"
          class="mt-2 text-caption secondary--text"
        >
          {{ $t('app.ratos.extruder.msg.both_move') }}
        </div>
      </template>

      <pressure-advance-adjust
        v-if="extruder.pressure_advance !== undefined"
        :key="extruder.key"
        :extruder-stepper="pressureAdvanceStepper"
      />
    </v-card-text>
  </collapsable-card>
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import PressureAdvanceAdjust from '@/components/widgets/toolhead/PressureAdvanceAdjust.vue'
import IdexMixin from '@/mixins/idex'
import StateMixin from '@/mixins/state'
import type { Extruder, ExtruderStepper, KnownExtruder } from '@/store/printer/types'
import { encodeGcodeParamValue } from '@/util/gcode-helpers'
import IdexExtruderMoves from './IdexExtruderMoves.vue'

/**
 * Controls either extruder without a tool change.
 */
@Component({
  components: {
    IdexExtruderMoves,
    PressureAdvanceAdjust
  }
})
export default class ExtruderCard extends Mixins(StateMixin, IdexMixin) {
  selectedKey: string | null = null

  get extruders(): Extruder[] {
    const knownExtruders: KnownExtruder[] = this.$typedGetters['printer/getExtruders']

    return knownExtruders
      .map(({ key }): Extruder | undefined => this.$typedGetters['printer/getExtruderByName'](key))
      .filter(extruder => extruder !== undefined)
  }

  /**
   * The extruder chosen in this card, or else the active one.
   */
  get extruder(): Extruder | undefined {
    const key = this.selectedKey ?? this.$typedState.printer.printer.toolhead.extruder

    return this.extruders.find(extruder => extruder.key === key) ?? this.extruders[0]
  }

  get temperatures(): Record<string, string> {
    return Object.fromEntries(
      this.extruders.map(({ key, temperature, target }) => [
        key,
        `${temperature.toFixed()}${target > 0 ? ` / ${target.toFixed()}` : ''} °C`
      ])
    )
  }

  get pressureAdvanceStepper(): ExtruderStepper | undefined {
    const extruder = this.extruder

    return (
      extruder && {
        key: extruder.key,
        name: extruder.key,
        prettyName: this.$filters.prettyCase(extruder.key),
        disconnected: extruder.disconnected,
        config: extruder.config,
        pressure_advance: extruder.pressure_advance,
        smooth_time: extruder.smooth_time
      }
    )
  }

  setTarget(target: number) {
    if (this.extruder) {
      this.sendGcode(
        `SET_HEATER_TEMPERATURE HEATER=${encodeGcodeParamValue(this.extruder.key)} TARGET=${target}`
      )
    }
  }
}
</script>
