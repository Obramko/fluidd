<template>
  <svg
    v-if="hasOutlines"
    :viewBox="viewBox"
    class="exclude-objects-map"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g :transform="transform">
      <rect
        class="bed"
        :x="bedSize.minX"
        :y="bedSize.minY"
        :width="bedSize.maxX - bedSize.minX"
        :height="bedSize.maxY - bedSize.minY"
      />
      <exclude-objects @cancel="$emit('cancel', $event)" />
    </g>
  </svg>
</template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator'
import type { BedSize, ExcludeObjectPart } from '@/store/printer/types'
import ExcludeObjects from './ExcludeObjects.vue'

/**
 * The objects of the current print on the bed, seen from the same side as in
 * the G-code preview.
 */
@Component({
  components: {
    ExcludeObjects
  }
})
export default class ExcludeObjectsMap extends Vue {
  get hasOutlines(): boolean {
    const parts: ExcludeObjectPart[] = this.$typedGetters['printer/getExcludeObjectParts']

    return parts.some(({ polygon, center }) => polygon?.length && center?.length)
  }

  get bedSize(): BedSize {
    return this.$typedGetters['printer/getBedSize']
  }

  get viewBox(): string {
    const { minX, minY, maxX, maxY } = this.bedSize

    return `${minX - 2} ${minY - 2} ${maxX - minX + 4} ${maxY - minY + 4}`
  }

  get transform(): string {
    const { minX, minY, maxX, maxY } = this.bedSize
    const { horizontal, vertical } = this.$typedState.config.uiSettings.gcodePreview.flip

    return [
      `translate(${horizontal ? minX + maxX : 0}, ${vertical ? minY + maxY : 0})`,
      `scale(${horizontal ? -1 : 1}, ${vertical ? -1 : 1})`
    ].join(' ')
  }
}
</script>

<style lang="scss" scoped>
.exclude-objects-map {
  display: block;
  max-height: 50vh;
  width: 100%;
}

.bed {
  fill: none;
  stroke: currentColor;
  stroke-opacity: 0.4;
}
</style>
