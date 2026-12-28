<template>
  <app-dialog
    v-model="open"
    :title="macroName"
    max-width="450"
    :save-button-text="$t('app.general.btn.send')"
    :save-button-disabled="!klippyReady || printerPrinting || !singleMode || disconnected || !valid"
    :valid.sync="valid"
    @save="handleSubmit"
  >
    <v-card-text>
      <v-alert
        v-if="!singleMode"
        dense
        text
        type="warning"
      >
        {{ $t('app.ratos.filament.msg.single_mode_only') }}
      </v-alert>

      <app-named-container :label="$t('app.ratos.filament.label.toolhead')">
        <app-btn-group class="d-flex">
          <app-btn
            v-for="(extruder, index) in extruders"
            :key="extruder.key"
            class="px-0 flex-grow-1"
            :color="index === toolhead ? 'primary' : undefined"
            :disabled="!singleMode || (pausedToolhead !== undefined && index !== pausedToolhead)"
            @click="selectToolhead(index)"
          >
            T{{ index }}
          </app-btn>
        </app-btn-group>
      </app-named-container>

      <div
        v-if="pausedToolhead !== undefined"
        class="text-caption secondary--text"
      >
        {{ $t('app.ratos.filament.msg.paused_toolhead', { toolhead: pausedToolhead }) }}
      </div>

      <div
        v-if="loadedFilament"
        class="mt-2 text-body-2 secondary--text"
      >
        {{ loadedFilament }}
      </div>

      <v-select
        v-if="takesProfile && profiles.length > 0"
        v-model="profile"
        class="mt-4"
        :items="profiles"
        :item-text="profileText"
        return-object
        clearable
        outlined
        dense
        hide-details
        :label="$t('app.ratos.filament.label.profile')"
        @change="temperature = profile?.temp ?? suggestedTemperature"
      />

      <v-text-field
        v-model.number="temperature"
        class="mt-4"
        type="number"
        outlined
        dense
        hide-details="auto"
        suffix="°C"
        :label="$t('app.ratos.filament.label.temperature')"
        :rules="[
          $rules.required,
          $rules.numberValid,
          $rules.numberGreaterThanOrEqual(minTemperature),
          $rules.numberLessThanOrEqual(maxTemperature)
        ]"
        @focus="$event.target.select()"
      />
    </v-card-text>
  </app-dialog>
</template>

<script lang="ts">
import { Component, Mixins, Prop, VModel, Watch } from 'vue-property-decorator'
import IdexMixin from '@/mixins/idex'
import StateMixin from '@/mixins/state'
import ToolheadMixin from '@/mixins/toolhead'
import type { FilamentProfile } from '@/store/filamentProfiles/types'
import type { Macro } from '@/store/macros/types'
import type { Extruder, KnownExtruder } from '@/store/printer/types'
import type { Spool } from '@/store/spoolman/types'
import { isKnown, sanitizeFilamentText } from '@/util/filament-check'
import { gcodeCommandBuilder } from '@/util/gcode-helpers'
import gcodeMacroParams from '@/util/gcode-macro-params'

/**
 * Asks for the toolhead and the temperature before a load or unload macro
 * that takes the TOOLHEAD and TEMP parameters.
 */
@Component({})
export default class FilamentDialog extends Mixins(StateMixin, ToolheadMixin, IdexMixin) {
  @VModel({ type: Boolean })
  open?: boolean

  @Prop({ type: Object, required: true })
  readonly macro!: Macro

  /**
   * If the macro loads filament rather than unloads it.
   */
  @Prop({ type: Boolean })
  readonly isLoad!: boolean

  valid = true
  toolhead = 0
  temperature = 0
  profile: FilamentProfile | null = null

  get macroName(): string {
    return this.macro.name.toUpperCase()
  }

  /**
   * In copy and mirror mode the second extruder follows the first one, so
   * RatOS can't move the filament of a single toolhead.
   */
  get singleMode(): boolean {
    return this.idexMode === 'single'
  }

  get extruders(): KnownExtruder[] {
    return this.$typedGetters['printer/getExtruders']
  }

  get extruder(): Extruder | undefined {
    const key = this.extruders[this.toolhead]?.key

    return key && this.$typedGetters['printer/getExtruderByName'](key)
  }

  get disconnected(): boolean {
    return this.extruder?.disconnected ?? true
  }

  get minTemperature(): number {
    return this.extruder?.min_extrude_temp ?? 170
  }

  get maxTemperature(): number {
    return this.extruder?.config.max_temp ?? 300
  }

  /**
   * During a pause RatOS ignores the TOOLHEAD parameter and uses the toolhead
   * that was printing, unless the print was in copy or mirror mode.
   */
  get pausedToolhead(): number | undefined {
    const pauseMacro: Macro | undefined = this.$typedGetters['macros/getMacroByName']('PAUSE')
    const { idex_mode, idex_toolhead } = pauseMacro?.variables ?? {}

    return this.printerPaused &&
      typeof idex_toolhead === 'number' &&
      !/^(?:copy|mirror)$/i.test(String(idex_mode))
      ? idex_toolhead
      : undefined
  }

  get toolMacro(): Macro | undefined {
    return this.$typedGetters['macros/getMacroByName'](`T${this.toolhead}`)
  }

  get spool(): Spool | undefined {
    const spoolId = this.toolMacro?.variables?.spool_id

    return spoolId ? this.$typedGetters['spoolman/getSpoolById'](+spoolId) : undefined
  }

  get loadedFilament(): string {
    const { filament_name, filament_type } = this.toolMacro?.variables ?? {}

    return this.spool?.filament_name || [filament_type, filament_name].filter(isKnown).join(' – ')
  }

  get profiles(): FilamentProfile[] {
    const profiles: FilamentProfile[] = this.$typedGetters['filamentProfiles/getFilamentProfiles']

    return profiles.filter(({ visible }) => visible !== false)
  }

  get macroParams() {
    return gcodeMacroParams(this.macro.config?.gcode ?? '')
  }

  /**
   * RatOS stores the name and the type of the loaded filament for the tool.
   */
  get takesProfile(): boolean {
    return this.isLoad && this.macroParams.some(({ name }) => name.toUpperCase() === '_TYPE')
  }

  get suggestedTemperature(): number {
    const defaultTemperature = this.macroParams.find(
      ({ name }) => name.toUpperCase() === 'TEMP'
    )?.value

    return (
      this.spool?.filament.settings_extruder_temp ||
      Number(this.toolMacro?.variables?.filament_temp) ||
      Number(defaultTemperature) ||
      this.minTemperature
    )
  }

  @Watch('open')
  onOpenChanged(value: boolean) {
    if (value) {
      this.profile = null

      const active = this.extruders.findIndex(({ key }) => key === this.activeExtruder?.key)

      this.selectToolhead(this.pausedToolhead ?? Math.max(active, 0))
    }
  }

  profileText({ type, name }: FilamentProfile): string {
    return `${type} – ${name}`
  }

  selectToolhead(toolhead: number) {
    this.toolhead = toolhead
    this.temperature = this.profile?.temp ?? this.suggestedTemperature
  }

  /**
   * The values carry quotes of their own, because RatOS passes them on to its
   * other macros without any.
   */
  get profileParams(): Record<string, string> {
    return this.profile
      ? {
          _NAME: `"${sanitizeFilamentText(this.profile.name)}"`,
          _TYPE: `"${sanitizeFilamentText(this.profile.type)}"`
        }
      : {}
  }

  handleSubmit() {
    this.sendGcode(
      gcodeCommandBuilder(this.macroName, {
        TOOLHEAD: this.toolhead,
        TEMP: this.temperature,
        ...this.profileParams
      }),
      `${this.$waits.onMacro}${this.macroName}`
    )
    this.open = false
  }
}
</script>
