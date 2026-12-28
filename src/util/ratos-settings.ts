import { cloneDeep, omit, sortBy } from 'lodash-es'
import type { MacroCategory } from '@/store/macros/types'

/**
 * The RatOS fork of Fluidd 1.31 had up to six columns. Moves the cards of the
 * columns this version doesn't show to the last one it does.
 */
export const mergeExtraContainers = <T>(layout: Record<string, T[]>) => {
  const extraContainerKeys = Object.keys(layout).filter(key => /^container[5-9]$/.test(key))

  for (const key of extraContainerKeys) {
    layout.container4 = [...(layout.container4 ?? []), ...layout[key]]
    delete layout[key]
  }
}

const columnsForSize = { xs: 1, sm: 1, md: 2, lg: 3, xl: 4 }

/**
 * The RatOS fork of Fluidd 1.31 saved one dashboard for each number of columns,
 * `dashboard-<columns>-<user>`. This version saves one for each screen size.
 * Gives every size without a layout the one with the closest number of columns.
 */
export const adoptColumnLayouts = <T>(layouts: Record<string, T>) => {
  const columnLayouts = Object.keys(layouts).flatMap(key => {
    const [, columns, user] = /^dashboard-([1-6])-(.+)$/.exec(key) ?? []

    return columns ? [{ key, columns: +columns, user }] : []
  })

  for (const [size, wanted] of Object.entries(columnsForSize)) {
    for (const { user } of columnLayouts) {
      const name = `dashboard-${size}-${user}`

      if (!(name in layouts)) {
        const [closest] = sortBy(
          columnLayouts.filter(layout => layout.user === user),
          ({ columns }) => Math.abs(columns - wanted)
        )

        layouts[name] = cloneDeep(layouts[closest.key])
      }
    }
  }
}

/**
 * The RatOS fork of Fluidd 1.31 kept the position of a macro category in
 * `order`, and `visible: false` hid it for good. This version uses the order of
 * the list and the options that hide a category in a given state.
 */
export const migrateCategories = (
  categories: (Omit<MacroCategory, 'visible'> & { order?: number; visible?: unknown })[]
): MacroCategory[] =>
  sortBy(categories, ({ order }) => order ?? Infinity).map(category => ({
    ...omit(category, 'order', 'visible', 'count'),
    ...(category.visible === false && {
      hideWhilePrinting: true,
      hideWhilePaused: true,
      hideWhileStandby: true
    })
  }))
