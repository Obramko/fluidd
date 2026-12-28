import Vue from 'vue'
import { Component } from 'vue-property-decorator'
import { getIdexMode, type IdexMode } from '@/util/idex'

@Component
export default class IdexMixin extends Vue {
  get idexMode(): IdexMode | undefined {
    return getIdexMode(this.$typedState.printer.printer.dual_carriage)
  }

  get isIdex(): boolean {
    return this.idexMode !== undefined
  }
}
