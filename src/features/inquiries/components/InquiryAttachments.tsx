import { useState } from 'react'
import { Button } from '@/components/ui'
import { showToast } from '@/components/feedback'
import { extractErrorMessage } from '@/services/api/client'
import { inquiriesApi } from '../services/inquiriesApi'
import { ATTACHMENT_KIND_LABELS, type InquiryAttachment } from '../types'

/**
 * The documents a customer sent with the request (passport, licence, photo).
 *
 * The files have no URL: each is fetched with the panel's sign-in when asked
 * for, then shown or saved from memory. Nothing is fetched just by opening the
 * request, so a long list of requests never pulls everyone's passports.
 */
export function InquiryAttachments({
  inquiryId,
  attachments,
}: {
  inquiryId: number
  attachments: InquiryAttachment[]
}) {
  if (attachments.length === 0) return null

  return (
    <div className="rounded-md border border-stone-200 p-4">
      <p className="text-sm font-medium text-stone-700">Documents ({attachments.length})</p>
      <ul className="mt-3 divide-y divide-stone-100">
        {attachments.map((attachment) => (
          <AttachmentRow key={attachment.id} inquiryId={inquiryId} attachment={attachment} />
        ))}
      </ul>
    </div>
  )
}

function AttachmentRow({
  inquiryId,
  attachment,
}: {
  inquiryId: number
  attachment: InquiryAttachment
}) {
  const [busy, setBusy] = useState<'open' | 'save' | null>(null)

  const fetchUrl = async () => {
    const blob = await inquiriesApi.downloadAttachment(inquiryId, attachment.id)
    // Typed from the record rather than the response, which the API already
    // sends as this type; a blob without one would download instead of show.
    return URL.createObjectURL(new Blob([blob], { type: attachment.content_type }))
  }

  const open = async () => {
    // Opened before the request, while the click still counts as the user's:
    // a tab opened after waiting on the network is what popup blockers stop.
    const tab = window.open('', '_blank')
    if (tab) tab.opener = null
    setBusy('open')
    try {
      const url = await fetchUrl()
      if (tab) tab.location.href = url
      else saveAs(url, attachment.original_name)
      // Long enough for the tab to load it; the tab keeps what it loaded.
      window.setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 60_000)
    } catch (error: unknown) {
      tab?.close()
      showToast(extractErrorMessage(error), 'error')
    } finally {
      setBusy(null)
    }
  }

  const save = async () => {
    setBusy('save')
    try {
      const url = await fetchUrl()
      saveAs(url, attachment.original_name)
      URL.revokeObjectURL(url)
    } catch (error: unknown) {
      showToast(extractErrorMessage(error), 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <span
        aria-hidden="true"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-navy-50 text-xs font-semibold text-navy-700"
      >
        {attachment.content_type === 'application/pdf' ? 'PDF' : 'IMG'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-stone-800">
          {ATTACHMENT_KIND_LABELS[attachment.kind] ?? attachment.kind}
        </p>
        <p className="truncate text-xs text-stone-500" dir="auto">
          {attachment.original_name} · {formatSize(attachment.size)}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={() => {
            void open()
          }}
        >
          {busy === 'open' ? 'Opening…' : 'Open'}
        </Button>
        <Button
          variant="ghost"
          disabled={busy !== null}
          onClick={() => {
            void save()
          }}
        >
          {busy === 'save' ? 'Downloading…' : 'Download'}
        </Button>
      </div>
    </li>
  )
}

function saveAs(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
