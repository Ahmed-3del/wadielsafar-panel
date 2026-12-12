import { createCrudApi } from '@/services/api/client'
import type { SearchTab } from '@/features/searchTabs/types'

export const searchTabsApi = createCrudApi<SearchTab, Partial<SearchTab>>('pages/search-tabs')
