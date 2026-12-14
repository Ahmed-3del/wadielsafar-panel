import { useQuery } from '@tanstack/react-query'
import { inquiriesApi } from '../services/inquiriesApi'
import type { Inquiry } from '../types'

/** How often to look again while the server is still reading a passport. A
 *  reading takes a few seconds; polling stops as soon as none is pending. */
export const PASSPORT_POLL_MS = 3000

export function isReadingPassport(inquiry: Inquiry | undefined): boolean {
  return (inquiry?.attachments ?? []).some((a) => a.extraction_status === 'pending')
}

export function useInquiry(id: number) {
  return useQuery({
    queryKey: ['inquiries', 'detail', id],
    queryFn: () => inquiriesApi.retrieve(id),
    enabled: Number.isFinite(id),
    refetchInterval: (query) => (isReadingPassport(query.state.data) ? PASSPORT_POLL_MS : false),
  })
}
