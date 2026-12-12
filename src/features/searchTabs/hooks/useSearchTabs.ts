import { useQuery } from '@tanstack/react-query'
import { searchTabsApi } from '../services/searchTabsApi'

export function useSearchTabs() {
  return useQuery({
    queryKey: ['search-tabs'],
    // Five rows — the whole list in one page.
    queryFn: () => searchTabsApi.list({ page_size: 20 }),
  })
}
