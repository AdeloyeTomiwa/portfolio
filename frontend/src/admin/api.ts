/** Admin API: typed calls and TanStack Query hooks. Every call goes through the auth context. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Education, Experience, Profile, Project, Skill, Stat, Testimonial } from '@/api'

import { useAuth } from './auth/authContext'

export type Resource = 'stats' | 'projects' | 'experience' | 'skills' | 'education' | 'testimonials'

export interface ResourceRow {
  id: number
  order: number
  visible: boolean
}

export interface ResourceTypes {
  stats: Stat
  projects: Project
  experience: Experience
  skills: Skill
  education: Education
  testimonials: AdminTestimonial
}

/** Admin view adds the submitter's private email and whether it came from /recommend. */
export interface AdminTestimonial extends Testimonial {
  email: string | null
  submitted: boolean
}

export interface AdminProfile extends Profile {
  cv_downloads: number
}

export type MessageStatus = 'new' | 'read' | 'archived'

export interface ContactMessage {
  id: number
  name: string
  email: string
  company: string | null
  topic: string | null
  message: string
  status: MessageStatus
  created_at: string
  updated_at: string
}

export interface UploadResult {
  url: string
  content_type: string
  kind: 'image' | 'pdf'
  size: number
  set_as_cv: boolean
}

export const adminKeys = {
  all: ['admin'] as const,
  list: (resource: Resource) => ['admin', resource] as const,
  profile: ['admin', 'profile'] as const,
  messages: (filter: 'inbox' | 'archived') => ['admin', 'messages', filter] as const,
}

/** Public query keys to refresh after an edit, so the live site shows the change at once. */
const PUBLIC_KEYS: Record<Resource | 'profile', string> = {
  stats: 'stats',
  projects: 'projects',
  experience: 'experience',
  skills: 'skills',
  education: 'education',
  testimonials: 'testimonials',
  profile: 'profile',
}

export function useInvalidate() {
  const qc = useQueryClient()
  return (what: Resource | 'profile') => {
    void qc.invalidateQueries({
      queryKey: what === 'profile' ? adminKeys.profile : adminKeys.list(what),
    })
    void qc.invalidateQueries({ queryKey: [PUBLIC_KEYS[what]] })
  }
}

export function useResourceList<R extends Resource>(resource: R) {
  const { request } = useAuth()
  return useQuery({
    queryKey: adminKeys.list(resource),
    queryFn: () => request<ResourceTypes[R][]>(`/admin/${resource}`),
  })
}

export function useResourceMutations<R extends Resource>(resource: R) {
  const { request } = useAuth()
  const qc = useQueryClient()
  const invalidate = useInvalidate()
  const key = adminKeys.list(resource)
  type Row = ResourceTypes[R]

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      request<Row>(`/admin/${resource}`, { method: 'POST', json: body }),
    onSuccess: () => invalidate(resource),
  })
  const update = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Record<string, unknown> }) =>
      request<Row>(`/admin/${resource}/${id}`, { method: 'PUT', json: body }),
    onSuccess: () => invalidate(resource),
  })
  const remove = useMutation({
    mutationFn: (id: number) =>
      request<undefined>(`/admin/${resource}/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidate(resource),
  })
  const reorder = useMutation({
    mutationFn: (ids: number[]) =>
      request<Row[]>(`/admin/${resource}/reorder`, { method: 'PATCH', json: { ids } }),
    // Optimistic: show the new order immediately, roll back if the API refuses.
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<Row[]>(key)
      if (previous) {
        const byId = new Map(previous.map((r) => [r.id, r]))
        qc.setQueryData<Row[]>(
          key,
          ids.flatMap((id, order) => {
            const row = byId.get(id)
            return row ? [{ ...row, order }] : []
          }),
        )
      }
      return { previous }
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => invalidate(resource),
  })
  return { create, update, remove, reorder }
}

export function useAdminProfile() {
  const { request } = useAuth()
  return useQuery({
    queryKey: adminKeys.profile,
    queryFn: () => request<AdminProfile>('/admin/profile'),
  })
}

export function useUpdateProfile() {
  const { request } = useAuth()
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      request<AdminProfile>('/admin/profile', { method: 'PUT', json: body }),
    onSuccess: () => invalidate('profile'),
  })
}

export function useUpload() {
  const { request } = useAuth()
  return useMutation({
    mutationFn: ({ file, setAsCv = false }: { file: File; setAsCv?: boolean }) => {
      const form = new FormData()
      form.append('file', file)
      if (setAsCv) form.append('set_as_cv', 'true')
      return request<UploadResult>('/admin/uploads', { method: 'POST', form })
    },
  })
}

export function useMessages(filter: 'inbox' | 'archived') {
  const { request } = useAuth()
  return useQuery({
    queryKey: adminKeys.messages(filter),
    queryFn: () =>
      request<ContactMessage[]>(
        filter === 'archived'
          ? '/admin/messages?status=archived&limit=200'
          : '/admin/messages?limit=200',
      ),
    refetchInterval: 60_000, // new messages show up without a reload
  })
}

export function useSetMessageStatus() {
  const { request } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: MessageStatus }) =>
      request<ContactMessage>(`/admin/messages/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'messages'] }),
  })
}
