<template>
  <div>
    <v-expansion-panels
      v-model="expanded"
      accordion
      multiple
    >
      <v-expansion-panel
        v-for="category in macros"
        v-show="category.macros.length > 0"
        :key="`category-${category.id}`"
      >
        <v-expansion-panel-header :style="categoryStyle(category)">
          <template #actions>
            <v-icon
              dense
              class="mr-1"
            >
              $expand
            </v-icon>
          </template>
          <div>
            {{ category.name ?? $t('app.general.label.uncategorized') }}
            <v-chip
              small
              class="ml-2"
            >
              {{ category.macros.length }}
            </v-chip>
            <app-btn
              icon
              class="ml-1"
              @click.prevent.stop="handleEditCategory(category?.id ?? '0')"
            >
              <v-icon small> $cog </v-icon>
            </app-btn>
          </div>
        </v-expansion-panel-header>

        <v-expansion-panel-content>
          <v-tooltip
            v-for="macro in category.macros"
            :key="`category-${macro.name}`"
            top
            :disabled="!macro.description"
          >
            <template #activator="{ on, attrs }">
              <macro-btn
                v-bind="attrs"
                :macro="macro"
                :loading="hasWait(`${$waits.onMacro}${macro.name}`)"
                class="me-2 mb-2 d-inline-block"
                v-on="on"
                @click="sendGcode($event, `${$waits.onMacro}${macro.name}`)"
              >
                {{ macro.alias || macro.name }}
              </macro-btn>
            </template>
            <span>{{ macro.description }}</span>
          </v-tooltip>
        </v-expansion-panel-content>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import StateMixin from '@/mixins/state'
import type { Macro, MacroCategory } from '@/store/macros/types'
import { isHiddenInState } from '@/util/macro-visibility'
import MacroBtn from './MacroBtn.vue'

type MacroGroup = Omit<MacroCategory, 'name' | 'visible' | 'count'> & {
  name: string | null
  macros: Macro[]
}

@Component({
  components: {
    MacroBtn
  }
})
export default class Macros extends Mixins(StateMixin) {
  /**
   * Hidden categories stay in the list without macros, because the expanded
   * ones are saved by index.
   */
  get macros(): MacroGroup[] {
    const categories: MacroGroup[] = this.$typedGetters['macros/getVisibleMacros']
    const state = this.printerState

    return categories.map(category => ({
      ...category,
      macros: isHiddenInState(category, state)
        ? []
        : category.macros.filter(macro => !isHiddenInState(macro, state))
    }))
  }

  categoryStyle({ color }: MacroGroup) {
    return color ? { borderLeft: `solid 4px ${color}` } : undefined
  }

  get expanded() {
    let expanded: number[] = this.$typedState.macros.expanded
    // Remove any indexes that may no longer exist.
    expanded = expanded.filter(i => i <= this.macros.length)
    return expanded
  }

  set expanded(val: number[]) {
    this.$typedDispatch('macros/saveExpanded', val)
  }

  handleEditCategory(categoryId: string) {
    this.$router.push({
      name: 'macro_category_settings',
      params: {
        categoryId
      }
    })
  }
}
</script>

<style lang="scss" scoped>
.v-expansion-panel::before {
  box-shadow: none;
}
</style>
