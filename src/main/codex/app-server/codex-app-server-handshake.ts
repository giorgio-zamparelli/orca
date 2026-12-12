import type { CodexAppServerConnection } from './codex-app-server-connection-types'

export const CODEX_APP_SERVER_INITIALIZE_TIMEOUT_MS = 30_000

/** The caller owns the bound; null leaves cancellation to its startup signal. */
export async function initializeCodexAppServerConnection(
  connection: CodexAppServerConnection,
  timeoutMs: number | null
): Promise<void> {
  await connection.request(
    'initialize',
    {
      clientInfo: { name: 'orca_desktop', title: 'Orca', version: '0.0.0' },
      capabilities: {
        experimentalApi: true,
        requestAttestation: false,
        mcpServerOpenaiFormElicitation: false,
        // Lets a user thread in Full Access show an MCP server's form instead of Codex declining it.
        extensions: { 'openai/standard-form-input': {} }
      }
    },
    { timeoutMs }
  )
  connection.notify('initialized')
}

/** Bounded even when the session is not: a Command that never answers would hold its caller until Orca quits. */
export async function initializeCodexAppServerSession(
  rpc: Pick<CodexAppServerConnection, 'request' | 'notify'>,
  session: { timeoutMs: number | null; experimentalApi?: boolean }
): Promise<void> {
  await rpc.request(
    'initialize',
    {
      clientInfo: { name: 'orca_desktop', title: 'Orca', version: '0.0.0' },
      ...(session.experimentalApi ? { capabilities: { experimentalApi: true } } : {})
    },
    { timeoutMs: session.timeoutMs === null ? CODEX_APP_SERVER_INITIALIZE_TIMEOUT_MS : null }
  )
  rpc.notify('initialized')
}
