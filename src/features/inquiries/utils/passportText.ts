import type { PassportText } from '../types'

/** Which part of the name is written first wherever the panel puts the whole
 *  name together. Passports themselves give surname first. */
export type NameOrder = 'given-first' | 'surname-first'

export const NAME_ORDER_KEY = 'wadi.panel.passportNameOrder'
export const DEFAULT_NAME_ORDER: NameOrder = 'given-first'

export function loadNameOrder(): NameOrder {
  try {
    const saved = window.localStorage.getItem(NAME_ORDER_KEY)
    return saved === 'surname-first' || saved === 'given-first' ? saved : DEFAULT_NAME_ORDER
  } catch {
    // Storage can be off (private windows, strict settings): use the default.
    return DEFAULT_NAME_ORDER
  }
}

export function saveNameOrder(order: NameOrder) {
  try {
    window.localStorage.setItem(NAME_ORDER_KEY, order)
  } catch {
    // Not remembered next time; this time still works.
  }
}

export function fullName(text: Pick<PassportText, 'surname' | 'given_names'>, order: NameOrder) {
  const parts =
    order === 'surname-first' ? [text.surname, text.given_names] : [text.given_names, text.surname]
  return parts.filter(Boolean).join(' ')
}

/** Always DD/MM/YYYY, whatever the browser's locale: the server sends ISO
 *  dates, read here as text so no time zone can move them a day. */
export function formatPassportDate(iso: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '')
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}

export const SEX_LABELS: Record<string, string> = { M: 'Male', F: 'Female' }

/** One field of the reading, as staff copy it. `check` names the passport's
 *  own check digit that covers it, where there is one. */
export interface PassportField {
  key: string
  label: string
  value: string
  check?: 'passport_number' | 'date_of_birth' | 'expiry_date'
}

export function passportFields(text: PassportText, order: NameOrder): PassportField[] {
  const fields: PassportField[] = [
    { key: 'full_name', label: 'Full name', value: fullName(text, order) },
    { key: 'surname', label: 'Surname', value: text.surname },
    { key: 'given_names', label: 'Given names', value: text.given_names },
    {
      key: 'passport_number',
      label: 'Passport number',
      value: text.passport_number,
      check: 'passport_number',
    },
    { key: 'nationality', label: 'Nationality', value: text.nationality },
    {
      key: 'date_of_birth',
      label: 'Date of birth',
      value: formatPassportDate(text.date_of_birth),
      check: 'date_of_birth',
    },
    {
      key: 'expiry_date',
      label: 'Expiry date',
      value: formatPassportDate(text.expiry_date),
      check: 'expiry_date',
    },
    { key: 'sex', label: 'Sex', value: SEX_LABELS[text.sex] ?? '' },
    { key: 'issuing_country', label: 'Issuing country', value: text.issuing_country },
  ]
  return fields.filter((field) => field.value)
}

/** The fields an agent needs for a booking or a form, one per line, ready to
 *  paste or send. The surname and given names are already in the full name. */
export function passportSummary(text: PassportText, order: NameOrder): string {
  return passportFields(text, order)
    .filter((field) => field.key !== 'surname' && field.key !== 'given_names')
    .map((field) => `${field.label}: ${field.value}`)
    .join('\n')
}
