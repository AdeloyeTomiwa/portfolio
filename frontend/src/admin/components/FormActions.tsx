import { Button } from '@/components/ui'

/** Save / Cancel row at the bottom of every editor. */
export function FormActions({
  saving,
  onCancel,
  saveLabel = 'Save',
}: {
  saving: boolean
  onCancel: () => void
  saveLabel?: string
}) {
  return (
    <div className="sticky bottom-0 -mx-5 -mb-4 mt-2 flex justify-end gap-2.5 bg-surface px-5 py-3 shadow-[inset_0_1px_0_var(--hair)]">
      <Button variant="secondary" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" loading={saving}>
        {saving ? 'Saving…' : saveLabel}
      </Button>
    </div>
  )
}
