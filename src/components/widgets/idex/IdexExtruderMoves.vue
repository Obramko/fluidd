<script lang="ts">
import { Component, Mixins, Prop } from 'vue-property-decorator'
import ExtruderMoves from '@/components/widgets/toolhead/ExtruderMoves.vue'
import type { Extruder, KnownExtruder } from '@/store/printer/types'
import { getExtrudeScripts } from '@/util/idex'

/**
 * The extrude and retract controls of the toolhead card for a given extruder.
 * The template and the checks are inherited: they use `activeExtruder`.
 */
@Component({})
export default class IdexExtruderMoves extends Mixins(ExtruderMoves) {
  @Prop({ type: String, required: true })
  readonly extruderKey!: Klipper.ExtruderKey

  /**
   * The owner of the motion queue the given extruder follows. In copy and
   * mirror mode this is the first extruder, and it moves both.
   */
  get activeExtruder(): Extruder | undefined {
    const extruder: Extruder | undefined = this.$typedGetters['printer/getExtruderByName'](
      this.extruderKey
    )
    const knownExtruders: KnownExtruder[] = this.$typedGetters['printer/getExtruders']
    const queueOwner = knownExtruders.find(({ key }) => key === extruder?.motion_queue)

    return queueOwner ? this.$typedGetters['printer/getExtruderByName'](queueOwner.key) : extruder
  }

  sendExtrudeGcode(amount: number, rate: number, wait?: string) {
    if (this.activeExtruder) {
      const scripts = getExtrudeScripts(
        this.activeExtruder.key,
        this.$typedState.printer.printer.toolhead.extruder,
        amount,
        rate
      )

      for (const script of scripts) {
        this.sendGcode(script, wait)
      }
    }
  }
}
</script>
