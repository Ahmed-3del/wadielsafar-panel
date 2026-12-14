import type { PassportText } from '@/features/inquiries/types'

/** The ICAO 9303 specimen passport (Anna Maria Eriksson of Utopia), as the
 *  server reads it: a made-up person, so tests carry no real data. */
export const PASSPORT_SPECIMEN: PassportText = {
  surname: 'ERIKSSON',
  given_names: 'ANNA MARIA',
  passport_number: 'L898902C3',
  nationality: 'UTO',
  issuing_country: 'UTO',
  date_of_birth: '1974-08-12',
  expiry_date: '2012-04-15',
  sex: 'F',
  mrz: [
    'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<',
    'L898902C36UTO7408122F1204159ZE184226B<<<<<10',
  ],
  checks: { passport_number: true, date_of_birth: true, expiry_date: true, composite: true },
  all_checks_pass: true,
}
