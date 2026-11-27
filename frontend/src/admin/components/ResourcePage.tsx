import { type ComponentType, useState } from 'react'

import { ApiError } from '@/api'
import { Button, ErrorNotice, Skeleton } from '@/components/ui'

import { type Resource, type ResourceTypes, useResourceList, useResourceMutations } from '../api'
import { ConfirmDialog, Dialog } from './Dialog'
import { PageHeader } from './PageHeader'
import { type Column, SortableTable } from './SortableTable'
import { Switch } from './controls'
import { useToast } from './toastContext'

export interface EditorProps<T> {
  /** null = creating a new item. */
  item: T | null
  /** Resolves on success; rejects with the ApiError so the editor can show field errors. */
  save: (body: Record<string, unknown>) => Promise<void>
  cancel: () => void
}

interface ResourcePageProps<R extends Resource> {
  resource: R
  title: string
  /** "project", "stat"... for button labels and messages. */
  singular: string
  description?: string
  columns: Column<ResourceTypes[R]>[]
  /** Text naming one row (drag handle label, delete confirmation). */
  rowLabel: (row: ResourceTypes[R]) => string
  Editor: ComponentType<EditorProps<ResourceTypes[R]>>
  editorSize?: 'md' | 'wide'
}

/**
 * List / create / edit / delete / show-hide / drag-reorder for one admin resource
 * (PRD FR-9). Each resource only supplies its columns and its editor form.
 */
export function ResourcePage<R extends Resource>({
  resource,
  title,
  singular,
  description,
  columns,
  rowLabel,
  Editor,
  editorSize = 'md',
}: ResourcePageProps<R>) {
  type Row = ResourceTypes[R]
  const { data: rows, isPending, isError, refetch, isRefetching } = useResourceList(resource)
  const { create, update, remove, reorder } = useResourceMutations(resource)
  const toast = useToast()
  const [editing, setEditing] = useState<Row | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Row | null>(null)
  const [toggling, setToggling] = useState<number | null>(null)

  const save = async (body: Record<string, unknown>) => {
    if (editing === 'new') await create.mutateAsync(body)
    else if (editing) await update.mutateAsync({ id: editing.id, body })
    toast('success', editing === 'new' ? `Added ${singular}.` : `Saved ${singular}.`)
    setEditing(null)
  }

  const toggleVisible = async (row: Row) => {
    setToggling(row.id)
    try {
      await update.mutateAsync({ id: row.id, body: { visible: !row.visible } })
      toast('success', `${rowLabel(row)} is now ${row.visible ? 'hidden' : 'visible'} on the site.`)
    } catch (err) {
      toast('error', errorText(err, 'Could not change visibility.'))
    } finally {
      setToggling(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      toast('success', `Deleted ${rowLabel(deleting)}.`)
      setDeleting(null)
    } catch (err) {
      toast('error', errorText(err, 'Could not delete.'))
    }
  }

  const onReorder = (ids: number[]) =>
    reorder.mutate(ids, {
      onSuccess: () => toast('success', 'Order saved.'),
      onError: (err) => toast('error', errorText(err, 'Could not save the new order.')),
    })

  const allColumns: Column<Row>[] = [
    ...columns,
    {
      header: 'Visible',
      className: 'w-20',
      cell: (row) => (
        <Switch
          checked={row.visible}
          onChange={() => void toggleVisible(row)}
          label={`Show ${rowLabel(row)} on the site`}
          disabled={toggling === row.id}
        />
      ),
    },
    {
      header: 'Actions',
      className: 'w-36 text-right',
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditing(row)}
            aria-label={`Edit ${rowLabel(row)}`}
          >
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDeleting(row)}
            aria-label={`Delete ${rowLabel(row)}`}
            className="text-danger-ink"
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={title}
        description={
          description ??
          'Drag rows to reorder. Hidden items stay here but are not shown on the site.'
        }
        action={<Button onClick={() => setEditing('new')}>Add {singular}</Button>}
      />

      {isPending ? (
        <div
          role="status"
          aria-label={`Loading ${title}`}
          className="flex flex-col gap-2 rounded-card bg-surface p-4 shadow-card"
        >
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : isError ? (
        <ErrorNotice
          what={title.toLowerCase()}
          onRetry={() => void refetch()}
          retrying={isRefetching}
        />
      ) : rows.length === 0 ? (
        <div className="rounded-card bg-surface p-8 text-center shadow-card">
          <p className="text-ink-3">No {title.toLowerCase()} yet.</p>
          <Button className="mt-4" onClick={() => setEditing('new')}>
            Add the first {singular}
          </Button>
        </div>
      ) : (
        <SortableTable
          rows={rows}
          columns={allColumns}
          onReorder={onReorder}
          rowLabel={rowLabel}
          isMuted={(r) => !r.visible}
        />
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? `Add ${singular}` : `Edit ${singular}`}
        size={editorSize}
      >
        {editing !== null && (
          <Editor
            key={editing === 'new' ? 'new' : editing.id}
            item={editing === 'new' ? null : editing}
            save={save}
            cancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${singular}?`}
        message={
          <>
            <strong className="font-semibold text-ink">{deleting ? rowLabel(deleting) : ''}</strong>{' '}
            will be removed for good. To keep it but take it off the site, switch "Visible" off
            instead.
          </>
        }
        busy={remove.isPending}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </>
  )
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof ApiError && err.detail ? err.detail : fallback
}
