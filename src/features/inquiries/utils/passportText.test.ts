import { afterEach, describe, expect, it, vi } from 'vitest'
import { PASSPORT_SPECIMEN as SPECIMEN } from '@/test/passportSpecimen'
import {
  NAME_ORDER_KEY,
  formatPassportDate,
  fullName,
  loadNameOrder,
  passportFields,
  passportSummary,
  saveNameOrder,
} from './passportText'

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('formatPassportDate', () => {
  it('always writes DD/MM/YYYY', () => {
    expect(formatPassportDate('1974-08-12')).toBe('12/08/1974')
    expect(formatPassportDate('2031-01-05')).toBe('05/01/2031')
  })

  it('leaves out a date the server could not make', () => {
    expect(formatPassportDate(null)).toBe('')
    expect(formatPassportDate('not a date')).toBe('')
  })
})

describe('fullName', () => {
  it('puts the given names first, or the surname', () => {
    expect(fullName(SPECIMEN, 'given-first')).toBe('ANNA MARIA ERIKSSON')
    expect(fullName(SPECIMEN, 'surname-first')).toBe('ERIKSSON ANNA MARIA')
  })

  it('does not leave a gap for a passport with one name', () => {
    expect(fullName({ surname: 'MADONNA', given_names: '' }, 'given-first')).toBe('MADONNA')
  })
})

describe('name order preference', () => {
  it('defaults to given names first', () => {
    expect(loadNameOrder()).toBe('given-first')
  })

  it('is remembered between visits', () => {
    saveNameOrder('surname-first')

    expect(window.localStorage.getItem(NAME_ORDER_KEY)).toBe('surname-first')
    expect(loadNameOrder()).toBe('surname-first')
  })

  it('ignores a stored value it does not know', () => {
    window.localStorage.setItem(NAME_ORDER_KEY, 'backwards')
    expect(loadNameOrder()).toBe('given-first')
  })

  it('still works when storage is off', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    expect(() => {
      saveNameOrder('surname-first')
    }).not.toThrow()
    expect(loadNameOrder()).toBe('given-first')
  })
})

describe('passportFields', () => {
  it('lists what staff copy, with dates and sex written out', () => {
    const fields = passportFields(SPECIMEN, 'surname-first')

    expect(fields.map((field) => [field.label, field.value])).toEqual([
      ['Full name', 'ERIKSSON ANNA MARIA'],
      ['Surname', 'ERIKSSON'],
      ['Given names', 'ANNA MARIA'],
      ['Passport number', 'L898902C3'],
      ['Nationality', 'UTO'],
      ['Date of birth', '12/08/1974'],
      ['Expiry date', '15/04/2012'],
      ['Sex', 'Female'],
      ['Issuing country', 'UTO'],
    ])
  })

  it('skips fields that were not read', () => {
    const fields = passportFields({ ...SPECIMEN, sex: '', date_of_birth: null }, 'given-first')

    expect(fields.map((field) => field.key)).not.toContain('sex')
    expect(fields.map((field) => field.key)).not.toContain('date_of_birth')
  })
})

describe('passportSummary', () => {
  it('is one field per line, with the name in the chosen order', () => {
    expect(passportSummary(SPECIMEN, 'given-first')).toBe(
      [
        'Full name: ANNA MARIA ERIKSSON',
        'Passport number: L898902C3',
        'Nationality: UTO',
        'Date of birth: 12/08/1974',
        'Expiry date: 15/04/2012',
        'Sex: Female',
        'Issuing country: UTO',
      ].join('\n'),
    )
  })
})
