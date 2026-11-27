import { type ChangeEvent, useId, useState } from 'react'

import { Button } from '@/components/ui'

import { useUpload } from '../api'
import { checkFile, IMAGE_TYPES, uploadErrorText } from '../uploadRules'
import { useToast } from './toastContext'

/** Multi-image upload for projects. First image = card preview and case-study hero. */
export function ImageUploader({
  value,
  onChange,
}: {
  value: string[]
  onChange: (urls: string[]) => void
}) {
  const id = useId()
  const upload = useUpload()
  const toast = useToast()
  const [pending, setPending] = useState(0)

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = '' // allow choosing the same file again
    let urls = value
    for (const file of files) {
      const problem = checkFile(file, IMAGE_TYPES)
      if (problem) {
        toast('error', problem)
        continue
      }
      setPending((n) => n + 1)
      try {
        const res = await upload.mutateAsync({ file })
        urls = [...urls, res.url]
        onChange(urls)
      } catch (err) {
        toast('error', uploadErrorText(err, file.name))
      } finally {
        setPending((n) => n - 1)
      }
    }
  }

  const move = (from: number, to: number) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    if (item !== undefined) next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-ink-2">Images</span>
        <span className="text-xs text-ink-3">
          JPG, PNG, WebP or AVIF, max 5 MB. The first is the cover.
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((url, i) => (
          <li key={url} className="overflow-hidden rounded-field bg-fill shadow-card">
            <img
              src={url}
              alt={`Image ${i + 1}`}
              width={320}
              height={180}
              loading="lazy"
              className="aspect-video w-full object-cover"
            />
            <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-xs">
              {i === 0 ? (
                <span className="font-medium text-accent-ink">Cover</span>
              ) : (
                <button
                  type="button"
                  onClick={() => move(i, 0)}
                  className="cursor-pointer text-ink-2 hover:text-ink"
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((u) => u !== url))}
                className="cursor-pointer text-danger-ink hover:underline"
                aria-label={`Remove image ${i + 1}`}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
        {Array.from({ length: pending }, (_, i) => (
          <li
            key={`pending-${i}`}
            className="flex aspect-video items-center justify-center rounded-field bg-fill text-xs text-ink-3"
          >
            Uploading…
          </li>
        ))}
      </ul>
      <input
        id={id}
        type="file"
        accept={IMAGE_TYPES}
        multiple
        className="sr-only"
        onChange={(e) => void onFiles(e)}
      />
      <Button
        variant="secondary"
        size="sm"
        className="mt-3"
        onClick={() => document.getElementById(id)?.click()}
        loading={pending > 0}
      >
        {pending > 0 ? 'Uploading…' : 'Add images'}
      </Button>
    </div>
  )
}
