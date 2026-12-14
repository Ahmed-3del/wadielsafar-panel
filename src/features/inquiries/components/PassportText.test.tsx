import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PASSPORT_SPECIMEN } from '@/test/passportSpecimen'
import { isReadingPassport } from '../hooks/useInquiry'
import type { Inquiry, InquiryAttachment } from '../types'
import { NAME_ORDER_KEY } from '../utils/passportText'
import { PassportText, SLOW_READING_MS } from './PassportText'

const readAttachment = vi.fn()
vi.mock('../services/inquiriesApi', () => ({
  inquiriesApi: {
    readAttachment: (...args: unknown[]) => readAttachment(...args) as unknown,
  },
}))

const showToast = vi.fn()
vi.mock('@/components/feedback', () => ({
  showToast: (...args: unknown[]) => showToast(...args) as unknown,
}))

const INQUIRY_ID = 3

function passport(overrides: Partial<InquiryAttachment> = {}): InquiryAttachment {
  return {
    id: 7,
    kind: 'passport',
    original_name: 'passport.jpg',
    content_type: 'image/jpeg',
    size: 1024,
    extraction_status: 'done',
    extracted_data: PASSPORT_SPECIMEN,
    created_at: '2026-12-12T10:00:00Z',
    ...overrides,
  }
}

function renderPassport(attachment: InquiryAttachment) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  queryClient.setQueryData<Partial<Inquiry>>(['inquiries', 'detail', INQUIRY_ID], {
    id: INQUIRY_ID,
    attachments: [attachment],
  })
  render(
    <QueryClientProvider client={queryClient}>
      <PassportText inquiryId={INQUIRY_ID} attachment={attachment} />
    </QueryClientProvider>,
  )
  return queryClient
}

function fieldValue(label: string) {
  const term = screen.getByText(label, { selector: 'dt' })
  return term.nextElementSibling?.textContent
}

const writeText = vi.fn()

beforeEach(() => {
  readAttachment.mockReset()
  showToast.mockReset()
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  window.localStorage.clear()
})

describe('PassportText', () => {
  it('shows what was read, with dates as DD/MM/YYYY', () => {
    renderPassport(passport())

    expect(screen.getByRole('heading', { name: 'Passport text' })).toBeInTheDocument()
    expect(fieldValue('Full name')).toBe('ANNA MARIA ERIKSSON')
    expect(fieldValue('Passport number')).toBe('L898902C3')
    expect(fieldValue('Date of birth')).toBe('12/08/1974')
    expect(fieldValue('Expiry date')).toBe('15/04/2012')
    expect(fieldValue('Sex')).toBe('Female')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('puts the surname first when asked, and remembers it', () => {
    renderPassport(passport())

    fireEvent.change(screen.getByLabelText('Name order'), { target: { value: 'surname-first' } })

    expect(fieldValue('Full name')).toBe('ERIKSSON ANNA MARIA')
    expect(window.localStorage.getItem(NAME_ORDER_KEY)).toBe('surname-first')
  })

  it('opens with the order chosen last time', () => {
    window.localStorage.setItem(NAME_ORDER_KEY, 'surname-first')

    renderPassport(passport())

    expect(fieldValue('Full name')).toBe('ERIKSSON ANNA MARIA')
  })

  it('copies one field', async () => {
    renderPassport(passport())

    fireEvent.click(screen.getByRole('button', { name: 'Copy passport number' }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('L898902C3')
    })
    expect(
      await within(screen.getByText('L898902C3').closest('div')!).findByText('Copied'),
    ).toBeInTheDocument()
  })

  it('copies every field at once, and sends the same text to WhatsApp', async () => {
    renderPassport(passport())

    fireEvent.click(screen.getByRole('button', { name: 'Copy all passport fields' }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1)
    })
    const summary = writeText.mock.calls[0][0] as string
    expect(summary).toContain('Full name: ANNA MARIA ERIKSSON')
    expect(summary).toContain('Date of birth: 12/08/1974')
    const whatsapp = screen.getByRole('link', { name: 'Send to WhatsApp' })
    expect(whatsapp).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(summary)}`)
    expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('says so when the clipboard is refused', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    renderPassport(passport())

    fireEvent.click(screen.getByRole('button', { name: 'Copy surname' }))

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(expect.stringContaining('Could not copy'), 'error')
    })
  })

  it('flags the fields whose check digit did not match', () => {
    renderPassport(
      passport({
        extracted_data: {
          ...PASSPORT_SPECIMEN,
          checks: { ...PASSPORT_SPECIMEN.checks, date_of_birth: false, composite: false },
          all_checks_pass: false,
        },
      }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent('check digits')
    const birthRow = screen.getByText('Date of birth', { selector: 'dt' }).parentElement!
    expect(within(birthRow).getByText('Check')).toBeInTheDocument()
    const numberRow = screen.getByText('Passport number', { selector: 'dt' }).parentElement!
    expect(within(numberRow).queryByText('Check')).not.toBeInTheDocument()
  })

  it.each([
    ['', 'This passport has not been read yet.', 'Read now'],
    ['not_found', 'No passport lines found', 'Try again'],
    ['failed', 'could not be read', 'Try again'],
  ] as const)('explains a %s reading and offers to read it', (status, message, button) => {
    renderPassport(passport({ extraction_status: status, extracted_data: {} }))

    expect(screen.getByRole('status')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: button })).toBeEnabled()
  })

  it('shows a reading in progress, without a second request', () => {
    renderPassport(passport({ extraction_status: 'pending', extracted_data: {} }))

    expect(screen.getByRole('status')).toHaveTextContent('Reading the passport')
    expect(screen.getByRole('button', { name: 'Read now' })).toBeDisabled()
  })

  it('offers to ask again when a reading takes too long', () => {
    vi.useFakeTimers()
    try {
      renderPassport(passport({ extraction_status: 'pending', extracted_data: {} }))

      act(() => {
        vi.advanceTimersByTime(SLOW_READING_MS)
      })

      expect(screen.getByRole('status')).toHaveTextContent('Still not read')
      expect(screen.getByRole('button', { name: 'Read now' })).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('asks the server to read it and puts the answer into the inquiry', async () => {
    const pending = passport({ extraction_status: 'pending', extracted_data: {} })
    readAttachment.mockResolvedValue(pending)
    const queryClient = renderPassport(
      passport({ extraction_status: 'failed', extracted_data: {} }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => {
      expect(readAttachment).toHaveBeenCalledWith(INQUIRY_ID, 7)
    })
    await waitFor(() => {
      const inquiry = queryClient.getQueryData<Inquiry>(['inquiries', 'detail', INQUIRY_ID])
      expect(inquiry?.attachments?.[0].extraction_status).toBe('pending')
      // Which is what keeps the inquiry polling until the reading is done.
      expect(isReadingPassport(inquiry)).toBe(true)
    })
  })

  it('reports a request that fails', async () => {
    readAttachment.mockRejectedValue(new Error('Network down'))
    renderPassport(passport({ extraction_status: 'failed', extracted_data: {} }))

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => {
      expect(showToast).toHaveBeenCalledWith(expect.any(String), 'error')
    })
  })
})

describe('isReadingPassport', () => {
  it('is true only while a passport is pending', () => {
    expect(isReadingPassport(undefined)).toBe(false)
    expect(isReadingPassport({ attachments: [passport()] } as Inquiry)).toBe(false)
    expect(
      isReadingPassport({ attachments: [passport({ extraction_status: 'pending' })] } as Inquiry),
    ).toBe(true)
  })
})
