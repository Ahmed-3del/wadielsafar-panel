import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { InquiryAttachment } from '../types'
import { InquiryAttachments } from './InquiryAttachments'

const downloadAttachment = vi.fn()
vi.mock('../services/inquiriesApi', () => ({
  inquiriesApi: {
    downloadAttachment: (...args: unknown[]) => downloadAttachment(...args) as unknown,
  },
}))

const showToast = vi.fn()
const revokeObjectURL = vi.fn()
vi.mock('@/components/feedback', () => ({
  showToast: (...args: unknown[]) => showToast(...args) as unknown,
}))

const PASSPORT: InquiryAttachment = {
  id: 7,
  kind: 'passport',
  original_name: 'جواز.pdf',
  content_type: 'application/pdf',
  size: 2.5 * 1024 * 1024,
  created_at: '2026-12-12T10:00:00Z',
}

const PHOTO: InquiryAttachment = {
  id: 8,
  kind: 'personal_photo',
  original_name: 'me.jpg',
  content_type: 'image/jpeg',
  size: 300 * 1024,
  created_at: '2026-12-12T10:00:00Z',
}

beforeEach(() => {
  downloadAttachment.mockReset()
  downloadAttachment.mockResolvedValue(new Blob(['%PDF-']))
  showToast.mockReset()
  URL.createObjectURL = vi.fn(() => 'blob:attachment')
  revokeObjectURL.mockReset()
  URL.revokeObjectURL = revokeObjectURL
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('InquiryAttachments', () => {
  it('shows nothing for a request without documents', () => {
    const { container } = render(<InquiryAttachments inquiryId={3} attachments={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('lists each document by what it is, with its name and size', () => {
    render(<InquiryAttachments inquiryId={3} attachments={[PASSPORT, PHOTO]} />)

    expect(screen.getByText('Documents (2)')).toBeInTheDocument()
    expect(screen.getByText('Passport')).toBeInTheDocument()
    expect(screen.getByText('جواز.pdf · 2.5 MB')).toBeInTheDocument()
    expect(screen.getByText('Personal photo')).toBeInTheDocument()
    expect(screen.getByText('me.jpg · 300 KB')).toBeInTheDocument()
    // Opening the request fetches no files.
    expect(downloadAttachment).not.toHaveBeenCalled()
  })

  it('opens a document in a tab opened on the click itself', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    render(<InquiryAttachments inquiryId={3} attachments={[PASSPORT]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    expect(open).toHaveBeenCalledWith('', '_blank')
    await waitFor(() => {
      expect(tab.location.href).toBe('blob:attachment')
    })
    expect(tab.opener).toBeNull()
    expect(downloadAttachment).toHaveBeenCalledWith(3, 7)
  })

  it('saves a document under the name the customer gave it', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<InquiryAttachments inquiryId={3} attachments={[PASSPORT]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Download' }))

    await waitFor(() => {
      expect(click).toHaveBeenCalledTimes(1)
    })
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('جواز.pdf')
    expect(link.href).toBe('blob:attachment')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:attachment')
  })

  it('closes the waiting tab and says why when the file cannot be fetched', async () => {
    downloadAttachment.mockRejectedValue(new Error('Network Error'))
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    render(<InquiryAttachments inquiryId={3} attachments={[PASSPORT]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(expect.any(String), 'error')
    })
    expect(tab.close).toHaveBeenCalled()
  })
})
