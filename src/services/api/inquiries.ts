import { apiClient, createCrudApi } from '@/services/api/client'
import type {
  Inquiry,
  InquiryAttachment,
  InquiryFilters,
  InquiryStatus,
} from '@/features/inquiries/types'
import type { ListParams, PaginatedResponse } from '@/types'

const base = createCrudApi<Inquiry>('inquiries')

export const inquiriesApi = {
  ...base,
  list: (params?: ListParams & InquiryFilters) =>
    apiClient
      .get<PaginatedResponse<Inquiry>>('/inquiries/', { params })
      .then((res) => res.data),
  updateStatus: (id: number, status: InquiryStatus) =>
    apiClient.patch<Inquiry>(`/inquiries/${id}/`, { status }).then((res) => res.data),
  /** One document a customer attached. Fetched as a blob, with the panel's
   *  own sign-in: the file has no public URL to link to. */
  downloadAttachment: (inquiryId: number, attachmentId: number) =>
    apiClient
      .get<Blob>(`/inquiries/${inquiryId}/attachments/${attachmentId}/`, { responseType: 'blob' })
      .then((res) => res.data),
  /** Ask the server to read a passport's text (again). Answers at once with
   *  the attachment, usually still 'pending'; the reading finishes on the
   *  server, and the inquiry shows it when refetched. */
  readAttachment: (inquiryId: number, attachmentId: number) =>
    apiClient
      .post<InquiryAttachment>(`/inquiries/${inquiryId}/attachments/${attachmentId}/read/`)
      .then((res) => res.data),
}
