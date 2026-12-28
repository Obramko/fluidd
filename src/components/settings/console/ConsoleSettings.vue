<template>
  <div>
    <v-subheader id="console">
      {{ $t('app.setting.title.console') }}
    </v-subheader>
    <v-card
      :elevation="5"
      dense
      class="mb-4"
    >
      <app-setting :title="$t('app.ratos.console.height')">
        <app-text-field
          :value="consoleHeight"
          :rules="[
            $rules.required,
            $rules.numberValid,
            $rules.numberGreaterThanOrEqual(100),
            $rules.numberLessThanOrEqual(800)
          ]"
          type="number"
          filled
          dense
          single-line
          hide-details="auto"
          suffix="px"
          submit-on-change
          @submit="setConsoleHeight"
        />
      </app-setting>

      <v-divider />

      <app-setting :title="$tc('app.setting.label.filter', 2)">
        <app-btn
          outlined
          small
          color="primary"
          @click="handleEditFilterDialog(null)"
        >
          <v-icon
            small
            left
          >
            $plus
          </v-icon>
          {{ $t('app.setting.btn.add_filter') }}
        </app-btn>
      </app-setting>

      <template v-for="filter in filters">
        <v-divider :key="`filter:divider:${filter.name}`" />

        <app-setting
          :key="`filter::${filter.name}`"
          :r-cols="3"
        >
          <template #title>
            {{ filter.name }}
          </template>

          <app-btn
            icon
            @click.stop="handleEditFilterDialog(filter)"
          >
            <v-icon dense> $edit </v-icon>
          </app-btn>

          <app-btn
            icon
            @click.stop="handleRemoveFilter(filter)"
          >
            <v-icon dense> $delete </v-icon>
          </app-btn>
        </app-setting>
      </template>

      <console-filter-dialog
        v-if="dialogState.open"
        v-model="dialogState.open"
        :filter="dialogState.filter"
        @save="handleSaveFilter"
      />
    </v-card>
  </div>
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import StateMixin from '@/mixins/state'
import type { ConsoleFilter } from '@/store/console/types'
import ConsoleFilterDialog from './ConsoleFilterDialog.vue'

@Component({
  components: {
    ConsoleFilterDialog
  }
})
export default class ConsoleSettings extends Mixins(StateMixin) {
  dialogState: any = {
    open: false,
    filter: null
  }

  get consoleHeight(): number {
    return this.$typedState.config.uiSettings.general.consoleHeight
  }

  setConsoleHeight(value: number) {
    this.$typedDispatch('config/saveByPath', {
      path: 'uiSettings.general.consoleHeight',
      value: +value,
      server: true
    })
  }

  get filters(): ConsoleFilter[] {
    return this.$typedState.console.consoleFilters
  }

  handleEditFilterDialog(filter: ConsoleFilter | null) {
    const filterCopy: ConsoleFilter = filter
      ? { ...filter }
      : {
          id: '',
          enabled: true,
          name: '',
          type: 'contains',
          value: ''
        }

    this.dialogState = {
      open: true,
      filter: filterCopy
    }
  }

  async handleRemoveFilter(filter: ConsoleFilter) {
    const result = await this.$confirm(
      this.$t('app.general.simple_form.msg.confirm_remove_console_filter', {
        name: filter.name
      }).toString()
    )

    if (result) {
      this.$typedDispatch('console/onRemoveFilter', filter)
    }
  }

  handleSaveFilter(filter: ConsoleFilter) {
    this.$typedDispatch('console/onSaveFilter', filter)
  }
}
</script>
