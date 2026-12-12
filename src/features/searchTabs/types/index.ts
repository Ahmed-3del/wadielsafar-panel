export interface SearchTab {
  id: number
  /** PACKAGES, VISAS, CRUISES, HOTELS or FLIGHTS — fixed by the website. */
  key: string
  /** Human name, supplied by the API so this list and the site agree. */
  label: string
  order: number
  show_on_mobile: boolean
  show_on_desktop: boolean
}

/** The two switches an editor can change on a tab. */
export type SearchTabDevice = 'show_on_mobile' | 'show_on_desktop'
