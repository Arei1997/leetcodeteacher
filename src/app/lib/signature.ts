/** Reads parameter names from `def name(a, b):` so test inputs can be labelled. */
export function parameterNames(code: string, functionName: string): string[] {
  const match = new RegExp(`def\\s+${functionName}\\s*\\(([^)]*)\\)`).exec(code)
  return (match?.[1] ?? '')
    .split(',')
    .map((part) => part.split(/[:=]/)[0]!.trim())
    .filter(Boolean)
}
