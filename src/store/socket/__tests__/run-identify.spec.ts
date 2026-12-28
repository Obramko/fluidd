import Vue from 'vue'
import { JsonRpcErrorCode } from '@/util/is-socket-error'

interface Context {
  dispatch: (action: string, payload: unknown) => Promise<void>
  state: { status: string; connectionId: number }
  rootGetters: Record<string, unknown>
}

// Imported this way because the types for the specs don't cover Vue's plugins
const { actions } = await vi.importActual<{
  actions: { runIdentify: (context: Context) => Promise<void> }
}>('../actions')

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
    }
  })

  const run = () =>
    actions.runIdentify({
      dispatch: async (action, payload) => {
        loaded[action] = payload
      },
      state,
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
  })

  it('creates the groups of an absent namespace', async () => {
    await run()

    expect(database).toMatchObject({ uiSettings: {}, macros: {} })
    expect(loaded).toMatchObject(vanillaStart)
  })

  it('keeps saved settings when one group is missing', async () => {
    const saved = { uiSettings: { general: { instanceName: 'Mine' } }, macros: { stored: [] } }
    database = { ...saved }

    await run()

    expect(database).toMatchObject(saved)
    expect(loaded['config/initUiSettings']).toEqual(saved.uiSettings)
  })

  it.each([
    ['nobody is logged in', { code: JsonRpcErrorCode.InvalidParams, message: 'Unauthorized' }],
    ['Moonraker fails', { code: 500, message: 'Internal error' }],
    ['the connection is lost', new Error('Socket closed')]
  ])('writes nothing when %s', async (_, error) => {
    errors['server.database.get_item'] = error

    await run()

    expect(database).toBeUndefined()
    expect(loaded).toMatchObject(vanillaStart)
  })
})
