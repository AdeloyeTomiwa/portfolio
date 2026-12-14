/** One typed TanStack Query hook per public endpoint. */
import { useMutation, useQuery } from '@tanstack/react-query'

import { apiGet, apiPost } from './client'
import type {
  ContactRequest,
  ContactResponse,
  Education,
  Experience,
  Health,
  Profile,
  Project,
  ProjectSummary,
  SkillGroup,
  Stat,
  Testimonial,
  TestimonialSubmission,
  TestimonialSubmissionResponse,
} from './types'

export const queryKeys = {
  health: ['health'] as const,
  profile: ['profile'] as const,
  stats: ['stats'] as const,
  projects: ['projects'] as const,
  project: (slug: string) => ['projects', slug] as const,
  experience: ['experience'] as const,
  skills: ['skills'] as const,
  education: ['education'] as const,
  testimonials: ['testimonials'] as const,
}

export const useHealth = () =>
  useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => apiGet<Health>('/health', signal),
    staleTime: 0,
  })

export const useProfile = () =>
  useQuery({
    queryKey: queryKeys.profile,
    queryFn: ({ signal }) => apiGet<Profile>('/profile', signal),
  })

export const useStats = () =>
  useQuery({
    queryKey: queryKeys.stats,
    queryFn: ({ signal }) => apiGet<Stat[]>('/stats', signal),
  })

export const useProjects = () =>
  useQuery({
    queryKey: queryKeys.projects,
    queryFn: ({ signal }) => apiGet<ProjectSummary[]>('/projects', signal),
  })

export const useProject = (slug: string) =>
  useQuery({
    queryKey: queryKeys.project(slug),
    queryFn: ({ signal }) => apiGet<Project>(`/projects/${encodeURIComponent(slug)}`, signal),
    enabled: slug.length > 0,
  })

export const useExperience = () =>
  useQuery({
    queryKey: queryKeys.experience,
    queryFn: ({ signal }) => apiGet<Experience[]>('/experience', signal),
  })

export const useSkills = () =>
  useQuery({
    queryKey: queryKeys.skills,
    queryFn: ({ signal }) => apiGet<SkillGroup[]>('/skills', signal),
  })

export const useEducation = () =>
  useQuery({
    queryKey: queryKeys.education,
    queryFn: ({ signal }) => apiGet<Education[]>('/education', signal),
  })

export const useTestimonials = () =>
  useQuery({
    queryKey: queryKeys.testimonials,
    queryFn: ({ signal }) => apiGet<Testimonial[]>('/testimonials', signal),
  })

/** POST /testimonials: saved hidden until the owner approves it. Never retried automatically. */
export const useSubmitTestimonial = () =>
  useMutation({
    mutationFn: (body: TestimonialSubmission) =>
      apiPost<TestimonialSubmissionResponse>('/testimonials', body),
    retry: false,
  })

/** POST /contact. Never retried automatically: a retry could send the message twice. */
export const useSendContact = () =>
  useMutation({
    mutationFn: (body: ContactRequest) => apiPost<ContactResponse>('/contact', body),
    retry: false,
  })
