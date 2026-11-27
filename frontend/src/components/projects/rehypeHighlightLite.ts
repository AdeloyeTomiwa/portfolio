/**
 * Minimal rehype plugin: syntax-highlights ```lang code blocks with lowlight, using only the
 * languages passed in. (rehype-highlight always bundles ~35 grammars, ~3x the size.)
 * Blocks without a known language are left as plain text.
 */
import type { LanguageFn } from 'highlight.js'
import { createLowlight } from 'lowlight'

interface HastText {
  type: 'text'
  value: string
}
interface HastElement {
  type: 'element'
  tagName: string
  properties?: { className?: unknown }
  children: HastNode[]
}
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] }

const isElement = (node: HastNode): node is HastElement => node.type === 'element'
const childrenOf = (node: HastNode): HastNode[] =>
  'children' in node && Array.isArray(node.children) ? node.children : []

function textOf(node: HastNode): string {
  if (node.type === 'text') return (node as HastText).value
  return childrenOf(node).map(textOf).join('')
}

function languageOf(code: HastElement): string | null {
  const classes = code.properties?.className
  if (!Array.isArray(classes)) return null
  const match = classes.find((c): c is string => typeof c === 'string' && c.startsWith('language-'))
  return match ? match.slice('language-'.length) : null
}

export function rehypeHighlightLite(options: { languages: Record<string, LanguageFn> }) {
  const lowlight = createLowlight(options.languages)

  const walk = (node: HastNode, parent: HastElement | null) => {
    if (isElement(node) && node.tagName === 'code' && parent?.tagName === 'pre') {
      const lang = languageOf(node)
      if (lang && lowlight.registered(lang)) {
        const tree = lowlight.highlight(lang, textOf(node))
        node.children = tree.children as HastNode[]
        const classes = Array.isArray(node.properties?.className) ? node.properties.className : []
        node.properties = { ...node.properties, className: [...classes, 'hljs'] }
      }
      return
    }
    for (const child of childrenOf(node)) walk(child, isElement(node) ? node : parent)
  }

  return (tree: HastNode) => walk(tree, null)
}
