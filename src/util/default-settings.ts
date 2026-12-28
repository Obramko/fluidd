import axios from 'axios'
import { consola } from 'consola'
import { isPlainObject, omit, pickBy } from 'lodash-es'
import { SocketActions } from '@/api/socketActions'
import { isFluiddContent } from './fluidd-content'

const DEFAULT_SETTINGS_FILE = '.fluidd-theme/default.json'

/**
 * Saves the settings backup `default.json` of the theme folder in Moonraker's
 * database. Meant for a new installation, it overwrites what is there.
 * @param isCurrent Tells if the socket is still the one of the printer at `apiUrl`.
 * @returns The settings that were saved.
 */
export const saveDefaultSettings = async (
  apiUrl: string,
  isCurrent: () => boolean
): Promise<Record<string, unknown>> => {
  const saved: Record<string, unknown> = {}

  try {
    // Fails when Moonraker has no authorization, and then no token is needed
    const token = await SocketActions.accessOneshotToken().catch(() => undefined)
    const query = `date=${Date.now()}${token ? `&token=${token}` : ''}`

    const { data: content } = await axios.get<unknown>(
      `${apiUrl}/server/files/config/${DEFAULT_SETTINGS_FILE}?${query}`
    )

    if (!isFluiddContent<Record<string, unknown>>('settings-backup', content)) {
      throw new Error('Not a settings backup')
    }

    // Webcams belong to the printer, not to the theme
    const settings = omit(pickBy(content.data, isPlainObject), 'webcams')

    for (const [key, value] of Object.entries(settings)) {
      if (!isCurrent()) break

      await SocketActions.serverDatabasePostItem(key, value)
      saved[key] = value
    }
  } catch (e) {
    consola.debug(`[Theme] failed to load ${DEFAULT_SETTINGS_FILE}`, e)
  }

  return saved
}
