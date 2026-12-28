<template>
  <div>
    <v-tooltip
      v-for="link in links"
      :key="`${link.title}-${link.href}`"
      right
      :disabled="isMobileViewport"
    >
      <template #activator="{ attrs, on }">
        <v-list-item
          :href="link.href"
          :target="link.newTab ? '_blank' : undefined"
          :rel="link.newTab ? 'noopener noreferrer' : undefined"
          v-bind="attrs"
          v-on="on"
        >
          <v-list-item-icon>
            <v-icon>{{ link.icon || '$openInNew' }}</v-icon>
          </v-list-item-icon>

          <v-list-item-content>
            <v-list-item-title>{{ link.title }}</v-list-item-title>
          </v-list-item-content>
        </v-list-item>
      </template>
      <span>{{ link.title }}</span>
    </v-tooltip>
  </div>
</template>

<script lang="ts">
import { consola } from 'consola'
import { Component, Mixins, Watch } from 'vue-property-decorator'
import BrowserMixin from '@/mixins/browser'
import FilesMixin from '@/mixins/files'
import { getPrinterBaseUrl, parseCustomNavLinks, type CustomNavLink } from '@/util/custom-nav-links'

/**
 * Links from `navi.json` in the theme folder. RatOS uses them for its
 * configurator.
 */
@Component({})
export default class AppCustomNavItems extends Mixins(FilesMixin, BrowserMixin) {
  links: CustomNavLink[] = []

  get linksFile(): string | undefined {
    return this.$typedGetters['config/getCustomThemeFile']('navi', ['.json'])
  }

  @Watch('linksFile', { immediate: true })
  async onLinksFile(value: string | undefined) {
    if (!value) {
      this.links = []
      return
    }

    try {
      const { data } = await this.serverFilesGet<unknown>(`config/${value}`)

      this.links = parseCustomNavLinks(
        data,
        getPrinterBaseUrl(this.$typedState.config.apiUrl, window.location.href)
      )
    } catch (error) {
      consola.warn(`[Theme] failed to load ${value}`, error)
    }
  }
}
</script>
