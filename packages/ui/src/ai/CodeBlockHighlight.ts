import type { JSX } from 'solid-js'

/* A small tokenizer standing in for prism-react-renderer: comments, strings, keywords, numbers, function names, JSON
   keys and punctuation. Good enough for snippets in a chat; not a parser. Used by CodeBlock and ToolGroupOutput. */

export type CodeTokenType = 'plain' | 'comment' | 'keyword' | 'string' | 'function' | 'number' | 'property' | 'punctuation'
export interface CodeToken {
  text: string
  type: CodeTokenType
}

const KEYWORDS = new Set(
  (
    'abstract as async await break case catch class const continue debugger declare def default defer del delete do elif else ' +
    'enum except export extends finally fn for from func function go if impl implements import in instanceof interface is ' +
    'keyof lambda let match mod mut namespace new not of or and package pass private protected pub public raise readonly ' +
    'return satisfies static struct super switch this throw trait try type typeof use var void while with yield ' +
    'then fi done esac echo local select where insert update into values set create table'
  ).split(' '),
)
const CONSTANTS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity', 'None', 'True', 'False', 'nil'])

const PLAIN = new Set(['text', 'txt', 'plain', 'plaintext', 'log', 'output', ''])
const HASH_COMMENTS = new Set(['bash', 'shell', 'sh', 'zsh', 'python', 'py', 'yaml', 'yml', 'toml', 'ruby', 'rb', 'dockerfile', 'makefile', 'ini', 'env'])
const NO_LINE_COMMENTS = new Set(['json', 'css', 'html', 'xml', 'markdown', 'md'])

const STRING = '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`'
const NUMBER = '\\b0x[\\da-fA-F]+\\b|\\b\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b'
const IDENT = '[A-Za-z_$][\\w$]*'
const PUNCT = '[{}()[\\].,;:<>=+\\-*/%!&|^~?@]+'

function pattern(language: string) {
  const comment = HASH_COMMENTS.has(language)
    ? '#[^\\n]*'
    : NO_LINE_COMMENTS.has(language)
      ? '/\\*[\\s\\S]*?\\*/|<!--[\\s\\S]*?-->'
      : '//[^\\n]*|/\\*[\\s\\S]*?\\*/'
  return new RegExp(`(${comment})|(${STRING})|(${NUMBER})|(${IDENT})|(${PUNCT})`, 'g')
}

/** Splits `code` into lines of coloured tokens. */
export function highlightCode(code: string, language = 'text'): CodeToken[][] {
  const lang = language.toLowerCase()
  const lines: CodeToken[][] = [[]]
  const push = (text: string, type: CodeTokenType) => {
    const parts = text.split('\n')
    parts.forEach((part, i) => {
      if (i > 0) lines.push([])
      if (part) lines[lines.length - 1]!.push({ text: part, type })
    })
  }
  if (PLAIN.has(lang)) {
    push(code, 'plain')
    return lines
  }

  const re = pattern(lang)
  let last = 0
  for (let m = re.exec(code); m; m = re.exec(code)) {
    if (m.index > last) push(code.slice(last, m.index), 'plain')
    const text = m[0]
    const after = code.slice(m.index + text.length)
    let type: CodeTokenType = 'plain'
    if (m[1]) type = 'comment'
    else if (m[2]) type = lang === 'json' && /^\s*:/.test(after) ? 'property' : 'string'
    else if (m[3]) type = 'number'
    else if (m[4]) {
      if (CONSTANTS.has(text)) type = 'number'
      else if (KEYWORDS.has(text) && lang !== 'json') type = 'keyword'
      else if (/^\s*\(/.test(after) || /^[A-Z][a-z]/.test(text)) type = 'function'
    } else if (m[5]) type = 'punctuation'
    push(text, type)
    last = m.index + text.length
    if (text.length === 0) re.lastIndex++
  }
  if (last < code.length) push(code.slice(last), 'plain')
  return lines
}

const STYLES: Record<CodeTokenType, JSX.CSSProperties | undefined> = {
  plain: undefined,
  comment: { color: 'var(--syntax-comment)', 'font-style': 'italic' },
  keyword: { color: 'var(--syntax-keyword)' },
  string: { color: 'var(--syntax-string)' },
  function: { color: 'var(--syntax-function)' },
  number: { color: 'var(--syntax-number)' },
  property: { color: 'var(--syntax-property)' },
  punctuation: { color: 'var(--syntax-punctuation)' },
}

export const codeTokenStyle = (type: CodeTokenType) => STYLES[type]
