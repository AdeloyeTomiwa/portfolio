import { z } from 'zod'

import type { ContactTopic } from '@/api'

/** Must match backend app/schemas/contact.py (ContactRequest). */
export const TOPICS: readonly ContactTopic[] = [
  'Full-time role',
  'Freelance project',
  'Collaboration',
  'Other',
]
export const MESSAGE_MAX = 5000

// eslint-disable-next-line no-control-regex -- deliberately matching control characters
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/
const singleLine = (value: string) => !CONTROL_CHARS.test(value)

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(100, 'Please keep your name under 100 characters.')
    .refine(singleLine, 'Please use a single line of plain text.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .pipe(z.email('Please enter a valid email address.')),
  company_or_website: z
    .string()
    .trim()
    .max(200, 'Please keep this under 200 characters.')
    .refine(singleLine, 'Please use a single line of plain text.'),
  topic: z
    .string()
    .refine((v) => (TOPICS as readonly string[]).includes(v), 'Please choose what this is about.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please write at least 10 characters.')
    .max(MESSAGE_MAX, `Please keep your message under ${MESSAGE_MAX.toLocaleString()} characters.`),
  /** Honeypot. Hidden from people; bots fill it in. */
  website_url: z.string(),
})

export type ContactFormInput = z.input<typeof contactSchema>
export type ContactFormValues = z.output<typeof contactSchema>

export const EMPTY_FORM: ContactFormInput = {
  name: '',
  email: '',
  company_or_website: '',
  topic: '',
  message: '',
  website_url: '',
}
