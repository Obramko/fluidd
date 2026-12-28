import type { MacroHideOptions } from '@/util/macro-visibility'

export interface MacrosState {
  stored: Macro[]
  categories: MacroCategory[]
  expanded: number[]
}

export interface Macro extends MacroHideOptions {
  name: string
  description?: string
  alias?: string
  visible: boolean
  categoryId?: string
  category?: MacroCategory
  assignTo?: string
  disabledWhilePrinting?: boolean
  color?: string
  config?: Klipper.GcodeMacroSettings
  order?: number
  variables?: Record<string, unknown>
}

export interface MacroCategory extends MacroHideOptions {
  id: string
  name: string
  color?: string
  count?: number
  visible?: number
}
