export type ServiceType = 'FLIGHT' | 'HOTEL' | 'PACKAGE' | 'VISA' | 'CRUISE' | 'CORPORATE' | 'OTHER'

export type InquiryStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'CLOSED'

export type AttachmentKind = 'personal_photo' | 'driving_licence' | 'passport'

/** A document the customer sent with the request. The file itself is not
 *  linked: it is fetched, signed in, from inquiriesApi.downloadAttachment. */
export interface InquiryAttachment {
  id: number
  kind: AttachmentKind
  original_name: string
  content_type: string
  size: number
  /** Passports only: whether the server has read the text off it yet. Empty
   *  for other documents and for passports sent before reading existed. */
  extraction_status?: ExtractionStatus
  /** What was read, once extraction_status is 'done'; {} otherwise. */
  extracted_data?: PassportText | Record<string, never>
  created_at: string
}

export type ExtractionStatus = '' | 'pending' | 'done' | 'not_found' | 'failed'

/** The text of a passport's machine-readable lines, as the server read it.
 *  Dates are ISO (YYYY-MM-DD), or null where the digits made no date. */
export interface PassportText {
  surname: string
  given_names: string
  passport_number: string
  nationality: string
  issuing_country: string
  date_of_birth: string | null
  expiry_date: string | null
  sex: string
  /** The two lines as read and corrected. */
  mrz: string[]
  /** Each check digit on the passport, and whether what was read matches it. */
  checks: Partial<
    Record<'passport_number' | 'date_of_birth' | 'expiry_date' | 'composite', boolean>
  >
  all_checks_pass: boolean
}

export const ATTACHMENT_KIND_LABELS: Record<AttachmentKind, string> = {
  personal_photo: 'Personal photo',
  driving_licence: 'Driving licence',
  passport: 'Passport',
}

export interface Inquiry {
  id: number
  name: string
  email: string
  phone: string
  service_type: ServiceType
  destination: number | null
  travel_date: string | null
  message: string
  status: InquiryStatus
  source: string
  /** Service-specific request data captured by the website request forms. */
  details: Record<string, string | number | boolean | null>
  /** Optional only so the panel keeps working against an API from before
   *  attachments existed. */
  attachments?: InquiryAttachment[]
  created_at: string
}

export interface InquiryFilters {
  status?: InquiryStatus
  service_type?: ServiceType
}

export const INQUIRY_STATUSES: InquiryStatus[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'CONVERTED',
  'CLOSED',
]

export const SERVICE_TYPES: ServiceType[] = [
  'FLIGHT',
  'HOTEL',
  'PACKAGE',
  'VISA',
  'CRUISE',
  'CORPORATE',
  'OTHER',
]
