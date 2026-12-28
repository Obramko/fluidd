<template>
  <app-dialog
    v-model="open"
    :title="title"
    max-width="350"
    @save="handleSave"
  >
    <v-card-text>
      <v-text-field
        v-model="newName"
        autofocus
        outlined
        :label="label"
        :rules="[$rules.required, customRules.uniqueName]"
        required
      />

      <template v-if="category">
        <app-setting :title="$t('app.general.label.color')">
          <app-btn
            outlined
            small
            color="primary"
            class="mr-1"
            @click="color = undefined"
          >
            {{ $t('app.setting.btn.reset') }}
          </app-btn>
          <app-color-picker
            :value="color || $vuetify.theme.currentTheme.secondary?.toString()"
            :title="$t('app.general.btn.set_color')"
            @input="color = $event"
          />
        </app-setting>

        <app-setting :title="$t('app.ratos.macros.hide_while')">
          <macro-hide-select v-model="hideOptions" />
        </app-setting>
      </template>
    </v-card-text>
  </app-dialog>
</template>

<script lang="ts">
import { pick } from 'lodash-es'
import { Component, Vue, Prop, VModel } from 'vue-property-decorator'
import type { MacroCategory } from '@/store/macros/types'
import type { MacroHideOptions } from '@/util/macro-visibility'
import MacroHideSelect from './MacroHideSelect.vue'

@Component({
  components: {
    MacroHideSelect
  }
})
export default class MacroCategoryDialog extends Vue {
  @VModel({ type: Boolean })
  open?: boolean

  @Prop({ type: String, required: true })
  readonly title!: string

  @Prop({ type: String, required: true })
  readonly label!: string

  @Prop({ type: String, required: true })
  readonly name!: string

  /**
   * The category to edit, if it isn't a new one.
   */
  @Prop({ type: Object })
  readonly category?: MacroCategory | null

  newName = ''
  color: string | null | undefined = null
  hideOptions: MacroHideOptions = {}

  get customRules() {
    return {
      uniqueName: (v: string) => {
        return (
          v.toLowerCase() === this.name.toLowerCase() ||
          !this.categories.some(c => c.name.toLowerCase() === v.toLowerCase()) ||
          this.$t('app.general.simple_form.error.exists')
        )
      }
    }
  }

  mounted() {
    this.newName = this.name
    this.color = this.category?.color
    this.hideOptions = pick(
      this.category ?? {},
      'hideWhilePrinting',
      'hideWhilePaused',
      'hideWhileStandby'
    )
  }

  get categories(): MacroCategory[] {
    return this.$typedGetters['macros/getCategories']
  }

  handleSave() {
    this.$emit('save', this.newName, { color: this.color, ...this.hideOptions })
    this.open = false
  }
}
</script>
