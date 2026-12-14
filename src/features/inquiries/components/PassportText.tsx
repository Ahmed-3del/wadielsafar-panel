import { useEffect, useState, type ReactNode } from 'react'
import { Badge, Button, Select } from '@/components/ui'
import { showToast } from '@/components/feedback'
import { useReadPassport } from '../hooks/useReadPassport'
import type { InquiryAttachment, PassportText as PassportTextData } from '../types'
import {
  loadNameOrder,
  passportFields,
  passportSummary,
  saveNameOrder,
  type NameOrder,
} from '../utils/passportText'

/**
 * The text read off the passport the customer attached: names, number,
 * nationality and dates, ready to copy into a booking or a visa form.
 *
 * Read on our own server from the passport's machine-readable lines (the two
 * lines of <<< at the foot of the photo page). It is the text only; nothing
 * here says the passport is genuine.
 */
export function PassportText({
  inquiryId,
  attachment,
}: {
  inquiryId: number
  attachment: InquiryAttachment
}) {
  const read = useReadPassport(inquiryId)
  const status = attachment.extraction_status ?? ''
  // Long enough for a reading the worker is doing; past it, the worker may be
  // down, and asking again is what makes the server read it itself.
  const slow = useTakingLong(status === 'pending', SLOW_READING_MS)
  const waiting = read.isPending || (status === 'pending' && !slow)

  const readButton = (label: string) => (
    <Button
      variant="secondary"
      disabled={waiting}
      onClick={() => {
        read.mutate(attachment.id)
      }}
    >
      {label}
    </Button>
  )

  return (
    <section
      aria-labelledby={`passport-text-${attachment.id}`}
      className="rounded-md border border-stone-200 p-4"
    >
      <h2 id={`passport-text-${attachment.id}`} className="text-sm font-medium text-stone-700">
        Passport text
      </h2>

      {status === 'done' && isPassportText(attachment.extracted_data) ? (
        <PassportFields text={attachment.extracted_data} onReadAgain={readButton('Read again')} />
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-600" role="status">
            {waiting ? NOT_READ.pending : slow ? SLOW : (NOT_READ[status] ?? NOT_READ[''])}
          </p>
          {readButton(status === 'not_found' || status === 'failed' ? 'Try again' : 'Read now')}
        </div>
      )}
    </section>
  )
}

export const SLOW_READING_MS = 20_000

const SLOW = 'Still not read. The reading service may be busy or stopped: Read now asks again.'

const NOT_READ: Record<string, string> = {
  '': 'This passport has not been read yet.',
  pending: 'Reading the passport… this takes a few seconds.',
  not_found:
    'No passport lines found in this file. It may be cropped or blurred, or not the photo page — read it from the file instead.',
  failed: 'This file could not be read. Try again, or read it from the file instead.',
}

/** True once `active` has stayed true for `ms`. */
function useTakingLong(active: boolean, ms: number) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => {
      setLate(true)
    }, ms)
    return () => {
      window.clearTimeout(timer)
      setLate(false)
    }
  }, [active, ms])
  return active && late
}

function isPassportText(data: InquiryAttachment['extracted_data']): data is PassportTextData {
  return Boolean(data && 'passport_number' in data)
}

function PassportFields({ text, onReadAgain }: { text: PassportTextData; onReadAgain: ReactNode }) {
  const [order, setOrder] = useState<NameOrder>(loadNameOrder)
  const fields = passportFields(text, order)
  const summary = passportSummary(text, order)

  return (
    <>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="passport-name-order" className="text-xs text-stone-500">
            Name order
          </label>
          <Select
            id="passport-name-order"
            value={order}
            className="w-48"
            onChange={(event) => {
              const next = event.target.value as NameOrder
              setOrder(next)
              saveNameOrder(next)
            }}
          >
            <option value="given-first">Given names first</option>
            <option value="surname-first">Surname first</option>
          </Select>
        </div>
        <div className="ms-auto flex flex-wrap gap-2">
          <CopyButton value={summary} label="Copy all" ariaLabel="Copy all passport fields" />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(summary)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-400"
          >
            Send to WhatsApp
          </a>
        </div>
      </div>

      {!text.all_checks_pass && (
        <p role="alert" className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Some of this did not match the passport&apos;s own check digits, so a character may have
          been misread. Compare the fields marked “Check” with the file before using them.
        </p>
      )}

      <dl className="mt-3 divide-y divide-stone-100">
        {fields.map((field) => {
          const failed = field.check !== undefined && text.checks[field.check] === false
          return (
            <div key={field.key} className="flex items-center gap-3 py-2">
              <dt className="w-36 shrink-0 text-xs uppercase tracking-wide text-stone-500">
                {field.label}
              </dt>
              <dd className="flex min-w-0 flex-1 items-center gap-2">
                <span className="truncate font-mono text-sm text-stone-900" dir="ltr">
                  {field.value}
                </span>
                {failed && <Badge tone="warning">Check</Badge>}
              </dd>
              <CopyButton
                value={field.value}
                label="Copy"
                ariaLabel={`Copy ${field.label.toLowerCase()}`}
                variant="ghost"
              />
            </div>
          )
        })}
      </dl>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
        <p className="text-xs text-stone-500">
          Read on our server from the passport&apos;s machine-readable lines. Names carry no check
          digit: compare them with the file.
        </p>
        {onReadAgain}
      </div>
    </>
  )
}

function CopyButton({
  value,
  label,
  ariaLabel,
  variant = 'secondary',
}: {
  value: string
  label: string
  ariaLabel: string
  variant?: 'secondary' | 'ghost'
}) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      // Clipboard access is refused over plain HTTP and in some browsers. The
      // text is on screen to select by hand, so say so rather than fail quietly.
      showToast('Could not copy — select the text and copy it by hand.', 'error')
    }
  }

  return (
    <Button
      variant={variant}
      aria-label={ariaLabel}
      className="shrink-0"
      onClick={() => {
        void copy()
      }}
    >
      {copied ? 'Copied' : label}
    </Button>
  )
}
