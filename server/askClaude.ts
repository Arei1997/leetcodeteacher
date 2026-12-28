import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import type { Plugin } from 'vite'
import { ASK_PATH, TUTOR_INSTRUCTIONS, type AskEvent } from '../src/app/lib/askPrompt.ts'

const MAX_BODY = 200_000

// No tools, plugins or MCP servers: the tutor can only write text.
const CLAUDE_ARGS = [
  '-p',
  '--safe-mode',
  '--no-chrome',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--no-session-persistence',
  '--tools', '',
  '--model', 'sonnet',
  '--effort', 'low',
  '--output-format', 'stream-json',
  '--include-partial-messages',
  '--verbose',
  '--system-prompt', TUTOR_INSTRUCTIONS,
]

/** Windows cannot start npm's `claude.cmd` without a shell, so find the program behind it. */
function findClaude(): string {
  if (process.platform !== 'win32') return 'claude'
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    for (const file of [
      join(dir, 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
      join(dir, 'claude.exe'),
    ]) {
      if (dir && existsSync(file)) return file
    }
  }
  return 'claude'
}

/** Drops the variables Claude Code sets for its own child processes. */
function cleanEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => name === 'CLAUDE_CONFIG_DIR' || !/^CLAUDE(CODE$|_)/.test(name),
    ),
  )
}

/** Another website open in the same browser must not be able to use your Claude account. */
export function isOwnPage(headers: { origin?: string; host?: string; 'content-type'?: string }): boolean {
  const { origin, host } = headers
  return (
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '') &&
    origin === `http://${host}` &&
    headers['content-type'] === 'application/json'
  )
}

/** Reads one line of Claude Code's stream-json output. */
export function readClaudeLine(line: string): AskEvent | null {
  let message
  try {
    message = JSON.parse(line)
  } catch {
    return null
  }
  if (message?.type === 'stream_event' && message.event?.delta?.type === 'text_delta') {
    return { text: message.event.delta.text }
  }
  if (message?.type === 'result') {
    return message.is_error ? { error: String(message.result || 'Claude could not answer.') } : { done: true }
  }
  return null
}

async function readPrompt(req: IncomingMessage): Promise<string | null> {
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    body += chunk
    if (body.length > MAX_BODY) return null
  }
  try {
    const { prompt } = JSON.parse(body)
    return typeof prompt === 'string' && prompt.trim() ? prompt : null
  } catch {
    return null
  }
}

async function handleAsk(req: IncomingMessage, res: ServerResponse) {
  const refuse = (status: number) => {
    res.statusCode = status
    res.end()
  }
  if (req.method !== 'POST') return refuse(405)
  if (!isOwnPage(req.headers)) return refuse(403)
  const prompt = await readPrompt(req)
  if (prompt === null) return refuse(400)

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  let finished = false
  const send = (event: AskEvent) => {
    if (finished) return
    res.write(`${JSON.stringify(event)}\n`)
    if (!('text' in event)) {
      finished = true
      res.end()
    }
  }

  const claude = spawn(findClaude(), CLAUDE_ARGS, { cwd: tmpdir(), env: cleanEnv(), windowsHide: true })
  // Closing the page or pressing Stop ends the answer.
  res.on('close', () => claude.kill())

  let pending = ''
  let problem = ''
  claude.stdout.setEncoding('utf8').on('data', (chunk: string) => {
    const lines = (pending + chunk).split('\n')
    pending = lines.pop() ?? ''
    for (const line of lines) {
      const event = readClaudeLine(line)
      if (event) send(event)
    }
  })
  claude.stderr.setEncoding('utf8').on('data', (chunk: string) => (problem = (problem + chunk).slice(-1000)))
  claude.on('error', () =>
    send({ error: 'Claude Code was not found on this computer. Install it, run `claude` once to sign in, then restart the app.' }),
  )
  claude.on('close', () => send({ error: problem.trim() || 'Claude stopped before it finished.' }))
  claude.stdin.on('error', () => {})
  claude.stdin.end(prompt)
}

/** Lets the app ask Claude through the Claude Code login on this computer. Development server only. */
export function askClaude(): Plugin {
  return {
    name: 'ask-claude',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(ASK_PATH, (req, res, next) => {
        handleAsk(req, res).catch(next)
      })
    },
  }
}
