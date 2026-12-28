<template>
  <div>
    <v-subheader id="filaments">
      {{ $t('app.ratos.filament.title.profiles') }}
    </v-subheader>
    <v-card
      :elevation="5"
      dense
      class="mb-4"
    >
      <app-setting>
        <app-btn
          outlined
          small
          color="primary"
          @click="openDialog()"
        >
          <v-icon
            small
            left
          >
            $plus
          </v-icon>
          {{ $t('app.ratos.filament.title.add_profile') }}
        </app-btn>
      </app-setting>

      <template v-for="profile in profiles">
        <v-divider :key="`profile:divider:${profile.id}`" />

        <app-setting
          :key="`profile:${profile.id}`"
          :title="profile.name"
          :sub-title="`${profile.type}, ${profile.temp} °C`"
          :r-cols="2"
        >
          <app-btn
            icon
            @click.stop="openDialog(profile)"
          >
            <v-icon dense> $edit </v-icon>
          </app-btn>

          <app-btn
            icon
            @click.stop="handleRemove(profile)"
          >
            <v-icon dense> $delete </v-icon>
          </app-btn>
        </app-setting>
      </template>

      <app-dialog
        v-if="draft"
        v-model="open"
        :title="
          draft.id === -1
            ? $t('app.ratos.filament.title.add_profile')
            : $t('app.ratos.filament.title.edit_profile')
        "
        max-width="500"
        @save="handleSave"
      >
        <v-card-text class="pa-0">
          <app-setting :title="$t('app.general.label.name')">
            <v-text-field
              v-model="draft.name"
              :rules="[$rules.required]"
              hide-details="auto"
              filled
              dense
            />
          </app-setting>

          <v-divider />

          <app-setting
            :title="$t('app.ratos.filament.label.type')"
            :sub-title="$t('app.ratos.filament.msg.type_hint')"
          >
            <v-text-field
              v-model="draft.type"
              :rules="[$rules.required]"
              placeholder="PLA"
              hide-details="auto"
              filled
              dense
            />
          </app-setting>

          <v-divider />

          <app-setting :title="$t('app.ratos.filament.label.temperature')">
            <v-text-field
              v-model.number="draft.temp"
              :rules="[$rules.required, $rules.numberValid, $rules.numberGreaterThan(0)]"
              type="number"
              suffix="°C"
              hide-details="auto"
              filled
              dense
            />
          </app-setting>
        </v-card-text>
      </app-dialog>
    </v-card>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator'
import type { FilamentProfile } from '@/store/filamentProfiles/types'
import { sanitizeFilamentText } from '@/util/filament-check'

/**
 * The filaments offered by the load dialog.
 */
@Component({})
export default class FilamentProfileSettings extends Vue {
  open = false
  draft: FilamentProfile | null = null

  get profiles(): FilamentProfile[] {
    return this.$typedGetters['filamentProfiles/getFilamentProfiles']
  }

  openDialog(profile?: FilamentProfile) {
    this.draft = profile ? { ...profile } : { id: -1, name: '', type: '', temp: 220 }
    this.open = true
  }

  handleSave() {
    if (this.draft) {
      this.$typedDispatch('filamentProfiles/saveFilamentProfile', {
        ...this.draft,
        name: sanitizeFilamentText(this.draft.name),
        type: sanitizeFilamentText(this.draft.type)
      })
    }

    this.open = false
  }

  async handleRemove(profile: FilamentProfile) {
    const result = await this.$confirm(
      this.$t('app.ratos.filament.msg.confirm_remove', { name: profile.name }).toString()
    )

    if (result) {
      this.$typedDispatch('filamentProfiles/removeFilamentProfile', profile)
    }
  }
}
</script>
