import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'

import { cx } from '@/lib/cx'

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

interface SortableTableProps<T extends { id: number }> {
  rows: T[]
  columns: Column<T>[]
  /** Called with every id in the new order after a drag. */
  onReorder: (ids: number[]) => void
  /** Accessible name of a row for the drag handle, e.g. the project title. */
  rowLabel: (row: T) => string
  /** Dims rows that are hidden from the public site. */
  isMuted?: (row: T) => boolean
}

/**
 * Table with drag-to-reorder (dnd-kit). Works with the mouse, touch and keyboard: focus a
 * handle, press Space to lift, arrow keys to move, Space to drop, Escape to cancel.
 */
export function SortableTable<T extends { id: number }>({
  rows,
  columns,
  onReorder,
  rowLabel,
  isMuted,
}: SortableTableProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const ids = rows.map((r) => r.id)
    const from = ids.indexOf(Number(active.id))
    const to = ids.indexOf(Number(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(ids, from, to))
  }

  return (
    <div className="overflow-x-auto rounded-card bg-surface shadow-card">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="text-[12.5px] text-ink-3 shadow-[inset_0_-1px_0_var(--hair)]">
              <th scope="col" className="w-10 px-2 py-2.5">
                <span className="sr-only">Reorder</span>
              </th>
              {columns.map((c) => (
                <th
                  key={c.header}
                  scope="col"
                  className={cx('px-3 py-2.5 font-medium', c.className)}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            <tbody>
              {rows.map((row) => (
                <SortableRow
                  key={row.id}
                  row={row}
                  columns={columns}
                  label={rowLabel(row)}
                  muted={isMuted?.(row) ?? false}
                />
              ))}
            </tbody>
          </SortableContext>
        </table>
      </DndContext>
    </div>
  )
}

function SortableRow<T extends { id: number }>({
  row,
  columns,
  label,
  muted,
}: {
  row: T
  columns: Column<T>[]
  label: string
  muted: boolean
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id })

  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cx(
        'bg-surface shadow-[inset_0_-1px_0_var(--hair)] last:shadow-none',
        isDragging && 'relative z-10 shadow-float',
        muted && 'text-ink-3',
      )}
    >
      <td className="px-2 py-2 align-middle">
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Reorder ${label}`}
          className="inline-flex size-8 cursor-grab touch-none items-center justify-center rounded-nav text-ink-4 hover:bg-fill hover:text-ink active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
            {[5, 10, 15].flatMap((y) =>
              [7, 13].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
            )}
          </svg>
        </button>
      </td>
      {columns.map((c) => (
        <td key={c.header} className={cx('px-3 py-2.5 align-middle', c.className)}>
          {c.cell(row)}
        </td>
      ))}
    </tr>
  )
}
