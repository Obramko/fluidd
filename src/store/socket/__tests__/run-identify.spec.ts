import axios from 'axios'
import Vue from 'vue'
import { JsonRpcErrorCode } from '@/util/is-socket-error'

interface Context {
  dispatch: (action: string, payload: unknown) => Promise<void>
  state: { status: string; connectionId: number }
  rootState: { config: { apiUrl: string } }
  rootGetters: Record<string, unknown>
}

// Imported this way because the types for the specs don't cover Vue's plugins
const { actions } = await vi.importActual<{
  actions: { runIdentify: (context: Context) => Promise<void> }
}>('../actions')

const theme = {
  meta: { app: 'Fluidd', version: '1.31.0-33', type: 'settings-backup' },
  data: {
    uiSettings: { general: { instanceName: 'RatOS' } },
    macros: { categories: [{ id: 'a', name: 'Calibration', order: 1 }] },
    webcams: { activeWebcam: 'all' }
  }
}

const notFound = { code: JsonRpcErrorCode.MethodNotFound, message: 'Not found' }

describe('runIdentify', () => {
  let database: Record<string, unknown> | undefined
  let errors: Record<string, unknown>
  let state: Context['state']
  let loaded: Record<string, unknown>

  const emit = vi.fn(async (method: string, { params }: { params?: Record<string, unknown> }) => {
    if (method in errors) throw errors[method]

    switch (method) {
      case 'server.database.get_item':
        if (params?.namespace !== 'fluidd' || !database) throw notFound

        return { value: { ...database } }

      case 'server.database.post_item':
        database = { ...database, [String(params?.key)]: params?.value }
        break

      case 'access.oneshot_token':
        return 'TOKEN'
    }
  })

  const run = () =>
    actions.runIdentify({
      dispatch: async (action, payload) => {
        loaded[action] = payload
      },
      state,
      rootState: { config: { apiUrl: 'http://printer' } },
      rootGetters: { 'config/getTokenKeys': {} }
    })

  const vanillaStart = {
    'config/initUiSettings': {},
    'macros/initMacros': {},
    onSetStatus: 'ready'
  }

  beforeEach(() => {
    database = undefined
    errors = {}
    state = { status: 'identifying', connectionId: 1 }
    loaded = {}

    emit.mockClear()
    Reflect.set(Vue, '$socket', { emit })
    vi.spyOn(axios, 'get').mockResolvedValue({ data: theme })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('saves and uses the settings of the theme', async () => {
    await run()

    const { uiSettings, macros } = theme.data

    expect(database).toMatchObject({ uiSettings, macros })
    expect(loaded).toMatchObject({
      'config/initUiSettings': uiSettings,
      'macros/initMacros': macros,
      onSetStatus: 'ready'
    })
  })

  it('leaves out the webcams', async () => {
    await run()

    expect(database?.webcams).toEqual({})
    expect(loaded['webcams/initWebcams']).toEqual({})
  })

  it('asks for the file with a token', async () => {
    await run()

    expect(vi.mocked(axios.get).mock.calls).toEqual([
      [
        expect.stringMatching(
          /^http:\/\/printer\/server\/files\/config\/\.fluidd-theme\/default\.json\?.*token=TOKEN$/
        )
      ]
    ])
  })

  it('asks for the file without a token when Moonraker has no authorization', async () => {
    errors['access.oneshot_token'] = notFound

    await run()

    expect(vi.mocked(axios.get).mock.calls).toEqual([[expect.not.stringContaining('token')]])
    expect(loaded['config/initUiSettings']).toEqual(theme.data.uiSettings)
  })

  it('starts as usual without the file', async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error('404'))

    await run()

    expect(loaded).toMatchObject(vanillaStart)
  })

  it.each([
    ['is not JSON', '{ "meta": '],
    ['is empty', ''],
    ['is not a settings backup', { ...theme, meta: { ...theme.meta, type: 'macros' } }],
    ['has no data', { ...theme, data: null }],
    ['has text as data', { ...theme, data: 'abc' }],
    ['has wrong values', { ...theme, data: { uiSettings: 5, macros: null } }]
  ])('starts as usual when the file %s', async (_, data) => {
    vi.mocked(axios.get).mockResolvedValue({ data })

    await run()

    expect(loaded).toMatchObject(vanillaStart)
    expect(database).toMatchObject({ uiSettings: {}, macros: {} })
    expect(database).not.toHaveProperty('0')
  })

  it('starts as usual when the settings cannot be saved', async () => {
    errors['server.database.post_item'] = notFound

    await run()

    expect(loaded).toMatchObject(vanillaStart)
  })

  it('keeps saved settings when one group is missing', async () => {
    const saved = { uiSettings: { general: { instanceName: 'Mine' } }, macros: { stored: [] } }
    database = { ...saved }

    await run()

    expect(axios.get).not.toHaveBeenCalled()
    expect(database).toMatchObject(saved)
    expect(loaded['config/initUiSettings']).toEqual(saved.uiSettings)
  })

  it('runs only once', async () => {
    await run()
    await run()

    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['nobody is logged in', { code: JsonRpcErrorCode.InvalidParams, message: 'Unauthorized' }],
    ['Moonraker fails', { code: 500, message: 'Internal error' }],
    ['the connection is lost', new Error('Socket closed')]
  ])('writes nothing when %s', async (_, error) => {
    errors['server.database.get_item'] = error

    await run()

    expect(axios.get).not.toHaveBeenCalled()
    expect(database).toBeUndefined()
    expect(loaded).toMatchObject(vanillaStart)
  })

  it('writes nothing when the connection changes while the file loads', async () => {
    vi.mocked(axios.get).mockImplementation(async () => {
      state.connectionId = 2

      return { data: theme }
    })

    await run()

    expect(database).toBeUndefined()
  })
})
