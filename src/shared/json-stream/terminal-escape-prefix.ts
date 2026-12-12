import { stripAnsiEscapeSequences } from '../terminal/protocol/escape/ansi-escape-sequences'

/** A Command that sets the tab color or title before starting its agent glues those escapes to the agent's first JSON line. */
export function withoutTerminalEscapePrefix(line: string): string {
  if (line.charCodeAt(0) !== 0x1b) {
    return line
  }
  // Why: only an escapes-only prefix is cut; a record's strings may hold C1 controls a whole-line strip would eat.
  const start = line.indexOf('{')
  return start > 0 && stripAnsiEscapeSequences(line.slice(0, start)).trim() === ''
    ? line.slice(start)
    : line
}
