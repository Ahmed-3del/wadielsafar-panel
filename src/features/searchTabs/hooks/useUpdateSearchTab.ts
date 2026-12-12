import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { PaginatedResponse } from '@/types'
import { searchTabsApi } from '../services/searchTabsApi'
import type { SearchTab, SearchTabDevice } from '../types'

type Page = PaginatedResponse<SearchTab>

interface Change {
  id: number
  field: SearchTabDevice
  value: boolean
}

export function useUpdateSearchTab() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, field, value }: Change) => searchTabsApi.update(id, { [field]: value }),

    /* Applied to the cache before the request goes out, so the checkbox moves
       on the click. Rolled back if the API refuses — it does when this would
       switch off the last tab on a device. */
    onMutate: async ({ id, field, value }) => {
      await queryClient.cancelQueries({ queryKey: ['search-tabs'] })
      const previous = queryClient.getQueryData<Page>(['search-tabs'])
      if (previous) {
        queryClient.setQueryData<Page>(['search-tabs'], {
          ...previous,
          results: previous.results.map((tab) => (tab.id === id ? { ...tab, [field]: value } : tab)),
        })
      }
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['search-tabs'], context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['search-tabs'] })
    },
  })
}
