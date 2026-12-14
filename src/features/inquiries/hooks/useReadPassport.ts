import { useMutation, useQueryClient } from '@tanstack/react-query'
import { showToast } from '@/components/feedback'
import { extractErrorMessage } from '@/services/api/client'
import { inquiriesApi } from '../services/inquiriesApi'
import type { Inquiry } from '../types'

/** Ask the server to read a passport attachment again. The attachment comes
 *  back 'pending' (or already read); putting it into the cached inquiry is
 *  what starts useInquiry polling until the reading is done. */
export function useReadPassport(inquiryId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (attachmentId: number) => inquiriesApi.readAttachment(inquiryId, attachmentId),
    onSuccess: (attachment) => {
      queryClient.setQueryData<Inquiry>(['inquiries', 'detail', inquiryId], (inquiry) =>
        inquiry
          ? {
              ...inquiry,
              attachments: (inquiry.attachments ?? []).map((a) =>
                a.id === attachment.id ? attachment : a,
              ),
            }
          : inquiry,
      )
    },
    onError: (error: unknown) => {
      showToast(extractErrorMessage(error), 'error')
    },
  })
}
