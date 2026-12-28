export interface PythonErrorInput {
  type: string
  message: string
  line?: number | null
  traceback?: string
}

export interface FriendlyPythonError {
  title: string
  explanation: string
  line: number | null
  original: string
}

/**
 * Extracts the most relevant 1-based line number from a Python traceback
 * referencing `<solution.py>` (or `<string>`).
 */
export function extractLineNumber(traceback?: string, explicitLine?: number | null): number | null {
  if (typeof explicitLine === 'number' && Number.isInteger(explicitLine) && explicitLine > 0) {
    return explicitLine
  }
  if (!traceback) return null
  const matches = [...traceback.matchAll(/File "(?:<solution\.py>|<string>)", line (\d+)/g)]
  if (matches.length > 0) {
    const last = matches[matches.length - 1]
    const num = Number(last?.[1])
    if (Number.isInteger(num) && num > 0) return num
  }
  return null
}

/**
 * Translates a Python exception into plain, beginner-friendly English with
 * actionable tips, while preserving the line number and original message.
 */
export function explainPythonError(input: PythonErrorInput): FriendlyPythonError {
  const type = input.type.trim() || 'Error'
  const message = input.message.trim()
  const line = extractLineNumber(input.traceback, input.line)
  const original = message ? `${type}: ${message}` : type
  const where = line !== null ? ` on line ${line}` : ''

  switch (type) {
    case 'SyntaxError': {
      let detail =
        'Python could not read this line because something in the punctuation or structure does not match its rules.'
      if (/expected ':'/i.test(message) || /invalid syntax/i.test(message)) {
        detail =
          'Python expected different punctuation here. Common causes: a missing colon `:` at the end of `def`, `if`, `for`, or `while`, an unclosed parenthesis `(` or bracket `[`, or using `=` instead of `==` in an `if` condition.'
      } else if (/unterminated string/i.test(message) || /EOL while scanning string/i.test(message)) {
        detail = 'A text string is missing its closing quote (`\'` or `"`).'
      } else if (/was never closed/i.test(message) || /unexpected EOF/i.test(message)) {
        detail = 'An opening `(`, `[`, or `{` was never closed with a matching `)`, `]`, or `}`.'
      }
      return {
        title: `Syntax error${where}`,
        explanation: detail,
        line,
        original,
      }
    }

    case 'IndentationError':
    case 'TabError':
      return {
        title: `Indentation problem${where}`,
        explanation:
          'Python uses spaces at the start of a line to know which lines belong inside a function, `if`, or loop. Make sure lines inside the same block line up with the same number of spaces (4 spaces per level is standard) and avoid mixing tabs and spaces.',
        line,
        original,
      }

    case 'NameError': {
      const nameMatch = message.match(/name '([^']+)' is not defined/)
      const missingName = nameMatch?.[1]
      return {
        title: `Unknown name${where}`,
        explanation: missingName
          ? `Python does not recognise \`${missingName}\`. Check for a typo, make sure you created \`${missingName}\` before using it, or wrap plain text in quotes if you meant a string.`
          : 'Python ran into a variable or function name it has not seen yet. Check for a spelling typo or make sure it is defined before this line.',
        line,
        original,
      }
    }

    case 'UnboundLocalError': {
      const varMatch = message.match(/local variable '([^']+)'/)
      const varName = varMatch?.[1]
      return {
        title: `Variable used before it has a value${where}`,
        explanation: varName
          ? `You tried to read \`${varName}\` before assigning it a starting value in this function. Set \`${varName}\` first (for example before your loop or \`if\`).`
          : 'You tried to read a variable before giving it a starting value inside this function.',
        line,
        original,
      }
    }

    case 'TypeError': {
      let detail = 'An operation was given a value of the wrong type (for example, adding a number to a string, or indexing a number).'
      if (/not subscriptable/i.test(message)) {
        detail =
          'You used square brackets `[...]` on a value that cannot be indexed (like `None` or a single number). Double-check that the variable actually holds a list, string, or dictionary.'
      } else if (/not iterable/i.test(message)) {
        detail =
          'You tried to loop over a value that is not a collection (like a single number or `None`). If you want to count up to `n`, use `range(n)`.'
      } else if (/takes \d+ positional argument/i.test(message) || /missing \d+ required positional argument/i.test(message)) {
        detail =
          'A function was called with the wrong number of inputs. Check the `def` line and make sure the parameter list matches what the tests pass.'
      } else if (/unsupported operand type/i.test(message) || /can only concatenate/i.test(message)) {
        detail =
          'You tried to combine two incompatible types (like adding a number and a string, or adding `None`). Check the type of each value on this line.'
      }
      return {
        title: `Type mismatch${where}`,
        explanation: detail,
        line,
        original,
      }
    }

    case 'IndexError':
      return {
        title: `Index out of range${where}`,
        explanation:
          'You asked for a position in a list or string that does not exist. Remember indexes start at `0` and stop at `len(items) - 1`, so `items[len(items)]` is one step too far. Also check what happens when the list is empty.',
        line,
        original,
      }

    case 'KeyError':
      return {
        title: `Missing dictionary key${where}`,
        explanation:
          'You looked up a key with `d[key]` that is not in the dictionary yet. Check `if key in d:` first, or use `d.get(key, default)` to provide a safe fallback.',
        line,
        original,
      }

    case 'ZeroDivisionError':
      return {
        title: `Division by zero${where}`,
        explanation:
          'Your code tried to divide (or take `%`) by `0`. Check whether a count or length could be zero before dividing.',
        line,
        original,
      }

    case 'AttributeError': {
      if (/NoneType/i.test(message)) {
        return {
          title: `Used a method on None${where}`,
          explanation:
            'A variable is `None` here, so calling a method on it failed. Common cause: list methods like `items.sort()` and `items.append(x)` modify the list in place and return `None`, so writing `items = items.append(x)` replaces your list with `None`.',
          line,
          original,
        }
      }
      return {
        title: `Unknown method or property${where}`,
        explanation:
          'That value does not have the method or attribute you called. Check the spelling and make sure the variable is the type you expect (for example, lists use `.append()`, sets use `.add()`, strings are immutable).',
        line,
        original,
      }
    }

    case 'ValueError':
      return {
        title: `Invalid value${where}`,
        explanation:
          'The type was right, but the actual value was not valid for this operation (for example, calling `int("abc")`, unpacking the wrong number of items, or calling `max([])` on an empty list).',
        line,
        original,
      }

    case 'RecursionError':
      return {
        title: `Too much recursion${where}`,
        explanation:
          'Your function called itself too many times without stopping. Check your base case — the condition that stops the recursion — and make sure each recursive call moves closer to it.',
        line,
        original,
      }

    case 'MissingFunctionError':
      return {
        title: 'Function not found',
        explanation: message || 'The required function was not found in your code. Keep the original `def` line name unchanged.',
        line: null,
        original,
      }

    case 'SystemExit':
      return {
        title: line ? `Your code quit on line ${line}` : 'Your code quit early',
        explanation:
          'Your code called `exit()` or `sys.exit()`, which stops Python before the function can answer. Use `return` to finish a function and hand back its answer.',
        line,
        original,
      }

    case 'TimeoutError':
      return {
        title: 'Code took too long (stopped after 10 seconds)',
        explanation:
          'Your code ran for more than 10 seconds, so we stopped it safely. This usually means a `while` loop never reached its stopping condition (for example, a pointer did not move inside the loop).',
        line: null,
        original,
      }

    default:
      return {
        title: `${type}${where}`,
        explanation:
          'Python stopped because of an error while running your code. Read the original message below and check the highlighted line.',
        line,
        original,
      }
  }
}
