<template>
  <app-dialog
    v-model="open"
    :title="$t('app.ratos.spools.title')"
    max-width="560"
    @save="handlePrint"
  >
    <v-card-text class="pa-0 text--primary">
      <div class="px-4 py-3">
        <div class="d-flex align-center">
          <div class="text-body-2 text-truncate">{{ filename }}</div>
          <v-chip
            v-if="idexMode && idexMode !== 'single'"
            small
            outlined
            color="primary"
            class="ml-2 flex-shrink-0"
          >
            {{ $t(`app.ratos.idex.${idexMode}`) }}
          </v-chip>
        </div>
        <div class="text-caption secondary--text">{{ fileInfo }}</div>
        <v-alert
          v-if="amountUnknown"
          dense
          text
          type="warning"
          class="mt-2 mb-0 text-body-2"
        >
          {{ $t('app.ratos.spools.msg.amount_unknown') }}
        </v-alert>
      </div>

      <div
        v-for="{ toolhead, spoolId, spool, info, messages } in rows"
        :key="`toolhead:${toolhead}`"
        class="idex-spool-dialog__toolhead"
      >
        <v-divider />

        <div class="px-4 py-3">
          <div class="d-flex align-center">
            <div class="text-subtitle-1 font-weight-bold mr-3">T{{ toolhead }}</div>

            <v-progress-circular
              v-if="spool"
              :rotate="-90"
              :size="44"
              :width="3"
              :value="spool.progress"
              color="primary"
              class="mr-3 flex-shrink-0"
            >
              <app-spool-icon
                :colors="spool.filament.colors"
                :multi-color-direction="spool.filament.multi_color_direction"
                :size="42"
              />
            </v-progress-circular>
            <v-icon
              v-else
              size="44"
              color="secondary"
              class="mr-3 flex-shrink-0"
            >
              $filament
            </v-icon>

            <div class="idex-spool-dialog__spool flex-grow-1">
              <template v-if="spool">
                <div>{{ spool.filament_name }}</div>
                <div class="text-caption secondary--text">{{ info }}</div>
              </template>
              <template v-else-if="spoolId != null">#{{ spoolId }}</template>
              <template v-else>{{ $t('app.ratos.spools.label.no_spool') }}</template>
            </div>

            <app-btn
              small
              class="ml-2 flex-shrink-0"
              :disabled="starting"
              @click="handleSelectSpool(toolhead, spoolId)"
            >
              {{ $t(`app.ratos.spools.btn.${spoolId != null ? 'change' : 'choose'}`) }}
            </app-btn>
          </div>

          <v-alert
            v-for="message in messages"
            :key="message"
            dense
            text
            type="warning"
            class="mt-2 mb-0 text-body-2"
          >
            {{ message }}
          </v-alert>
        </div>
      </div>
    </v-card-text>

    <template #actions>
      <app-btn
        v-if="spoolmanUrl"
        :href="spoolmanUrl"
        target="_blank"
        rel="noopener noreferrer"
        color="primary"
        text
        type="button"
      >
        {{ $t('app.spoolman.btn.manage_spools') }}
      </app-btn>

      <v-spacer />

      <app-btn
        text
        color="warning"
        type="button"
        @click="open = false"
      >
        {{ $t('app.general.btn.cancel') }}
      </app-btn>
      <app-btn
        :color="hasWarnings ? 'warning' : 'primary'"
        type="submit"
        :loading="starting"
        :disabled="starting"
      >
        {{ hasWarnings ? $t('app.ratos.spools.btn.print_anyway') : $t('app.general.btn.print') }}
      </app-btn>
    </template>
  </app-dialog>
</template>

<script lang="ts">
import { Component, Mixins, Watch } from 'vue-property-decorator'
import { SocketActions } from '@/api/socketActions'
import IdexMixin from '@/mixins/idex'
import StateMixin from '@/mixins/state'
import type { AppFile, AppFileWithMeta } from '@/store/files/types'
import type { Macro } from '@/store/macros/types'
import type { KnownExtruder } from '@/store/printer/types'
import type { Spool, SpoolSelectionDialogState } from '@/store/spoolman/types'
import { isKnown } from '@/util/filament-check'
import getFilePaths from '@/util/get-file-paths'
import {
  getExpectedFilaments,
  getSetSpoolScript,
  getSpoolWarnings,
  type SpoolWarning
} from '@/util/idex-spools'
import { isMoonrakerNotFoundError } from '@/util/is-socket-error'

type SpoolRow = {
  toolhead: number
  spoolId: number | null
  spool?: Spool
  info: string
  messages: string[]
}

/**
 * Shows the spools of both toolheads before a print and starts it. RatOS takes
 * the spool of a toolhead from its tool macro, so a change is written there.
 */
@Component({})
export default class IdexSpoolDialog extends Mixins(StateMixin, IdexMixin) {
  /** The spools chosen here, by toolhead. They are written when the print starts. */
  changes: Record<number, number | null> = {}

  /** The toolhead the dialog for one spool is open for. */
  selecting: number | null = null

  starting = false

  get open(): boolean {
    return this.$typedState.spoolman.idexDialog.show
  }

  set open(show: boolean) {
    this.$typedCommit('spoolman/setIdexDialogState', {
      ...this.$typedState.spoolman.idexDialog,
      show
    })
  }

  get filename(): string {
    return this.$typedState.spoolman.idexDialog.filename?.replace(/^\//, '') ?? ''
  }

  get file(): AppFile | AppFileWithMeta | undefined {
    const { filename, rootPath } = getFilePaths(this.filename, 'gcodes')

    return this.$typedGetters['files/getFile'](rootPath, filename)
  }

  get fileWithMeta(): AppFileWithMeta | undefined {
    return this.file && 'filament_type' in this.file ? this.file : undefined
  }

  get requiredLength(): number | undefined {
    return this.file && 'filament_total' in this.file ? this.file.filament_total : undefined
  }

  get requiredWeight(): number | undefined {
    return this.file && 'filament_weight_total' in this.file
      ? this.file.filament_weight_total
      : undefined
  }

  get showWeight(): boolean {
    return this.$typedState.config.uiSettings.spoolman.remainingFilamentUnit === 'weight'
  }

  get checkType(): boolean {
    return this.$typedState.config.uiSettings.spoolman.warnOnFilamentTypeMismatch
  }

  get checkAmount(): boolean {
    return this.$typedState.config.uiSettings.spoolman.warnOnNotEnoughFilament
  }

  get amountUnknown(): boolean {
    return this.file != null && !this.requiredLength && (this.checkType || this.checkAmount)
  }

  get fileInfo(): string {
    const types = this.fileWithMeta?.filament_type?.filter(isKnown)
    const amount = this.formatAmount(this.requiredWeight, this.requiredLength)

    return [
      types?.length && this.$t('app.ratos.spools.label.sliced_for', { types: types.join(', ') }),
      amount &&
        this.$t(`app.ratos.spools.label.${this.idexMode === 'single' ? 'in_total' : 'for_each'}`, {
          amount
        })
    ]
      .filter(Boolean)
      .join(' · ')
  }

  get toolMacros(): (Macro | undefined)[] {
    return [0, 1].map(toolhead => this.$typedGetters['macros/getMacroByName'](`T${toolhead}`))
  }

  get storedSpoolIds(): (number | null)[] {
    return this.toolMacros.map(macro => {
      const spoolId = macro?.variables?.spool_id

      return typeof spoolId === 'number' && spoolId > 0 ? spoolId : null
    })
  }

  get spoolIds(): (number | null)[] {
    return this.storedSpoolIds.map((spoolId, toolhead) =>
      toolhead in this.changes ? this.changes[toolhead] : spoolId
    )
  }

  get remapped(): boolean {
    const macro: Macro | undefined =
      this.$typedGetters['macros/getMacroByName']('_IDEX_REMAP_TOOLHEADS')

    return /^true$/i.test(String(macro?.variables?.enabled))
  }

  get rows(): SpoolRow[] {
    const mode = this.idexMode ?? 'single'
    const spools = this.spoolIds.map((spoolId): Spool | undefined =>
      spoolId != null ? this.$typedGetters['spoolman/getSpoolById'](spoolId) : undefined
    )

    const warnings = getSpoolWarnings(
      this.spoolIds.map((spoolId, toolhead) => {
        const storedType = this.toolMacros[toolhead]?.variables?.filament_type

        return {
          spoolId,
          unknown: spoolId != null && !spools[toolhead],
          material: spools[toolhead]?.filament.material,
          storedType: isKnown(storedType) ? storedType : undefined,
          remainingLength: spools[toolhead]?.remaining_length
        }
      }),
      {
        expected: getExpectedFilaments(this.fileWithMeta, mode, this.remapped),
        requiredLength: this.requiredLength,
        mode,
        checkType: this.checkType,
        checkAmount: this.checkAmount
      }
    )

    return this.spoolIds.map((spoolId, toolhead) => {
      const spool = spools[toolhead]

      return {
        toolhead,
        spoolId,
        spool,
        info: spool ? this.getSpoolInfo(spool) : '',
        messages: warnings[toolhead].map(warning => this.getMessage(warning, spool))
      }
    })
  }

  get hasWarnings(): boolean {
    return this.amountUnknown || this.rows.some(({ messages }) => messages.length > 0)
  }

  get spoolmanUrl(): string | undefined {
    return this.$typedGetters['spoolman/getSpoolmanUrl']
  }

  formatAmount(weight?: number, length?: number): string {
    if (this.showWeight && weight != null) {
      return this.$filters.getReadableWeightString(weight)
    }

    return length != null ? this.$filters.getReadableLengthString(length) : ''
  }

  getSpoolInfo(spool: Spool): string {
    const amounts = [
      this.formatAmount(spool.remaining_weight, spool.remaining_length),
      this.formatAmount(spool.initial_weight, spool.initial_length)
    ]

    return [spool.filament.material, amounts.filter(Boolean).join(' / '), `#${spool.id}`]
      .filter(Boolean)
      .join(' · ')
  }

  getMessage(warning: SpoolWarning, spool?: Spool): string {
    switch (warning.type) {
      case 'no-spool':
        return this.$t('app.ratos.spools.msg.no_spool').toString()

      case 'unknown-spool':
        return this.$t('app.ratos.spools.msg.unknown_spool').toString()

      case 'mismatch': {
        const { expected, loaded } = warning

        return this.$t('app.ratos.spools.msg.mismatch', { expected, loaded }).toString()
      }

      case 'not-enough': {
        const { copies } = warning
        // both amounts in the same unit
        const showWeight = this.requiredWeight != null && spool?.remaining_weight != null

        return this.$t(`app.ratos.spools.msg.not_enough${copies > 1 ? '_both' : ''}`, {
          left: this.formatAmount(
            showWeight ? spool?.remaining_weight : undefined,
            spool?.remaining_length
          ),
          required: this.formatAmount(
            showWeight ? (this.requiredWeight ?? 0) * copies : undefined,
            (this.requiredLength ?? 0) * copies
          )
        }).toString()
      }
    }
  }

  @Watch('open')
  onOpenChanged(value: boolean) {
    if (value) {
      this.changes = {}
      this.selecting = null

      if (this.filename && this.file == null) {
        SocketActions.serverFilesMetadata(this.filename, {
          suppressError: isMoonrakerNotFoundError
        })
      }
    }
  }

  handleSelectSpool(toolhead: number, spoolId: number | null) {
    this.selecting = toolhead
    this.$typedCommit('spoolman/setDialogState', {
      show: true,
      spoolSelectionOnly: true,
      targetMacro: `T${toolhead}`,
      selectedSpoolId: spoolId ?? undefined
    })
  }

  @Watch('$typedState.spoolman.dialog')
  onSpoolDialogChanged(dialog: SpoolSelectionDialogState) {
    if (dialog.show || this.selecting == null) {
      return
    }

    // the dialog drops this flag when a spool was chosen, and keeps it when it was cancelled
    if (!dialog.spoolSelectionOnly) {
      this.$set(this.changes, this.selecting, dialog.selectedSpoolId ?? null)
    }

    this.selecting = null
  }

  async handlePrint() {
    if (this.starting) {
      return
    }

    this.starting = true

    try {
      await this.writeSpools()
      await SocketActions.printerPrintStart(this.filename)
    } catch {
      // the error is already shown, and the dialog stays open for another try
      return
    } finally {
      this.starting = false
    }

    if (this.$route.name !== 'home') {
      this.$router.push({ name: 'home' })
    }

    this.open = false
  }

  async writeSpools() {
    const spoolIds = this.spoolIds
    const printerConfig: Klipper.ConfigState = this.$typedGetters['printer/getPrinterConfig']
    const changes = Object.fromEntries(
      Object.entries(this.changes).filter(
        ([toolhead, spoolId]) => spoolId !== this.storedSpoolIds[+toolhead]
      )
    )
    const script = getSetSpoolScript(changes, !!printerConfig.save_variables)

    if (script) {
      this.addConsoleEntry(script)
      await SocketActions.printerGcodeScript(script)
    }

    const extruders: KnownExtruder[] = this.$typedGetters['printer/getExtruders']
    const activeExtruder = this.$typedState.printer.printer.toolhead.extruder
    const toolhead = Math.max(
      extruders.findIndex(({ key }) => key === activeExtruder),
      0
    )

    if (spoolIds[toolhead] !== this.$typedState.spoolman.activeSpool) {
      await SocketActions.serverSpoolmanPostSpoolId(spoolIds[toolhead] ?? undefined)
    }
  }
}
</script>

<style lang="scss" scoped>
.idex-spool-dialog__spool {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
