import 'highlight.js/styles/github.css'
import './markdown.css'

import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { rehypeHighlightLite } from './rehypeHighlightLite'

// Only the languages a case study is likely to use, to keep the detail-page chunk small.
const LANGUAGES = { bash, css, javascript, json, python, sql, typescript, xml, yaml }

/**
 * Case-study Markdown. Raw HTML is dropped (`skipHtml`), so admin content can never inject
 * markup or scripts, and editor notes like <!-- TODO --> never show.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="case-study">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlightLite, { languages: LANGUAGES }]]}
        components={{
          a: ({ href, children: text }) => {
            const external = href ? /^https?:\/\//.test(href) : false
            return (
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {text}
              </a>
            )
          },
          img: ({ src, alt }) => (
            <img
              src={typeof src === 'string' ? src : undefined}
              alt={alt ?? ''}
              loading="lazy"
              decoding="async"
              width={800}
              height={450}
            />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
