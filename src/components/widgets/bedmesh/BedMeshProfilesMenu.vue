<template>
  <div class="d-inline-block">
    <v-menu
      left
      offset-y
      transition="slide-y-transition"
    >
      <template #activator="{ on, attrs, value }">
        <app-btn
          v-bind="attrs"
          small
          class="me-1 my-1"
          :disabled="!klippyReady"
          v-on="on"
        >
          {{ $t('app.ratos.bedmesh.profiles') }}
          <v-icon
            small
            class="ms-1"
            :class="{ 'rotate-180': value }"
          >
            $chevronDown
          </v-icon>
        </app-btn>
      </template>
      <v-list dense>
        <v-list-item
          v-for="item in bedMeshProfiles"
          :key="item.name"
          :input-value="item.active"
          @click="item.active || loadProfile(item.name)"
        >
          <v-list-item-content>
            <v-list-item-title>{{ item.name }}</v-list-item-title>
            <v-list-item-subtitle>{{ item.range.toFixed(4) }}</v-list-item-subtitle>
          </v-list-item-content>
          <v-list-item-action>
            <app-btn
              icon
              small
              :disabled="item.adaptive"
              @click.stop="removeProfile(item.name)"
            >
              <v-icon small> $delete </v-icon>
            </app-btn>
          </v-list-item-action>
        </v-list-item>

        <v-divider v-if="bedMeshProfiles.length > 0" />

        <v-list-item
          :disabled="!meshLoaded"
          @click="handleOpenSaveDialog()"
        >
          <v-list-item-title>{{ $t('app.general.btn.save_as') }}</v-list-item-title>
        </v-list-item>
        <v-list-item
          :disabled="!meshLoaded"
          @click="clearMesh()"
        >
          <v-list-item-title>{{ $t('app.general.btn.clear_profile') }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>

    <save-mesh-dialog
      v-model="saveDialogState.open"
      :existing-name="saveDialogState.existingName"
      :adaptive="saveDialogState.adaptive"
      @save="handleMeshSave"
    />
  </div>
</template>

<script lang="ts">
import { Component, Mixins } from 'vue-property-decorator'
import BedMeshControls from './BedMeshControls.vue'
import SaveMeshDialog from './SaveMeshDialog.vue'

/**
 * The profile actions of the tune page as a menu for the dashboard card.
 */
@Component({
  components: {
    SaveMeshDialog
  }
})
export default class BedMeshProfilesMenu extends Mixins(BedMeshControls) {}
</script>
