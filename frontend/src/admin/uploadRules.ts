import { ApiError } from '@/api'

export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif'
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

/** Client-side pre-check (the API re-checks the real bytes). Returns an error or null. */
export function checkFile(file: File, accept: string): string | null {
  if (!accept.split(',').includes(file.type)) return `${file.name}: unsupported file type.`
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: larger than 5 MB.`
  return null
}

export function uploadErrorText(err: unknown, name: string): string {
  if (err instanceof ApiError && err.detail) return `${name}: ${err.detail}`
  return `${name}: upload failed.`
}

export const PDF_TYPES = 'application/pdf'
