import { Component, Mixins } from 'vue-property-decorator'
import type { AppFile, AppFileWithMeta } from '@/store/files/types'
import type { Macro } from '@/store/macros/types'
import type { KnownExtruder } from '@/store/printer/types'
import type { Spool } from '@/store/spoolman/types'
import { getFilamentMismatches, isKnown, type ToolFilament } from '@/util/filament-check'
import IdexMixin from './idex'

@Component
export default class FilamentCheckMixin extends Mixins(IdexMixin) {
  /**
   * What RatOS has stored for each tool, or else the spool of the tool.
   */
  get toolFilaments(): ToolFilament[] {
    const extruders: KnownExtruder[] = this.$typedGetters['printer/getExtruders']

    return extruders.map((_, tool) => {
      const macro: Macro | undefined = this.$typedGetters['macros/getMacroByName'](`T${tool}`)
      const { filament_type, filament_name, spool_id } = macro?.variables ?? {}

      if (isKnown(filament_type)) {
        return { type: filament_type, name: String(filament_name ?? '') }
      }

      const spool: Spool | undefined = spool_id
        ? this.$typedGetters['spoolman/getSpoolById'](+spool_id)
        : undefined

      return { type: spool?.filament.material, name: spool?.filament_name }
    })
  }

  /**
   * If the spools of both toolheads are asked for before a print. That dialog
   * compares the filaments itself. It needs tool macros that hold a spool, and
   * leaves prints with an MMU or AFC alone.
   */
  get usesIdexSpoolDialog(): boolean {
    const { mmu, AFC } = this.$typedState.printer.printer

    return (
      this.isIdex &&
      mmu?.enabled !== true &&
      AFC == null &&
      this.$typedState.config.uiSettings.spoolman.autoSpoolSelectionDialog &&
      this.$typedGetters['spoolman/getAvailable'] &&
      ['T0', 'T1'].every(name => {
        const macro: Macro | undefined = this.$typedGetters['macros/getMacroByName'](name)

        return macro?.variables != null && 'spool_id' in macro.variables
      })
    )
  }

  /**
   * Resolves to `false` when the file needs other filaments than the loaded
   * ones and the user doesn't want to print it.
   */
  async confirmFilaments(file?: AppFile | AppFileWithMeta): Promise<boolean> {
    if (!this.isIdex || this.usesIdexSpoolDialog || !file || !('filament_type' in file)) {
      return true
    }

    const mismatches = getFilamentMismatches(file, this.toolFilaments)

    if (mismatches.length === 0) {
      return true
    }

    const lines = mismatches.map(({ tool, expected, loaded }) =>
      this.$t('app.ratos.filament.msg.mismatch', { tool, expected, loaded }).toString()
    )

    return (
      (await this.$confirm({
        title: this.$t('app.ratos.filament.title.mismatch').toString(),
        message: [...lines, '', this.$t('app.ratos.filament.msg.print_anyway')].join('\n')
      })) ?? false
    )
  }
}
