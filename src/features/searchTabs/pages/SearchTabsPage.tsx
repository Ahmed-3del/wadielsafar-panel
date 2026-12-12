import { Card } from '@/components/ui'
import { Spinner, ErrorState, showToast } from '@/components/feedback'
import { extractErrorMessage } from '@/services/api/client'
import { useSearchTabs } from '../hooks/useSearchTabs'
import { useUpdateSearchTab } from '../hooks/useUpdateSearchTab'
import type { SearchTab, SearchTabDevice } from '../types'

const DEVICES: { field: SearchTabDevice; label: string }[] = [
  { field: 'show_on_mobile', label: 'Mobile' },
  { field: 'show_on_desktop', label: 'Desktop' },
]

/*
 * The tabs across the top of the homepage search — packages, visas, cruises,
 * hotels, flights — and which screens each one shows on.
 *
 * Two checkboxes per tab rather than one, because a phone fits the tabs in a
 * single row and a desktop has room to spare: a tab can earn its place on one
 * and not the other. A tab with both off is dimmed, same as a hidden homepage
 * section.
 */
export function SearchTabsPage() {
  const { data, isLoading, isError, error, refetch } = useSearchTabs()
  const update = useUpdateSearchTab()

  if (isLoading) return <Spinner label="Loading search tabs…" />
  if (isError) {
    return (
      <ErrorState
        message={error ? extractErrorMessage(error) : 'Could not load the search tabs.'}
        onRetry={() => {
          void refetch()
        }}
      />
    )
  }

  const tabs = [...(data?.results ?? [])].sort((a, b) => a.order - b.order)

  const setShown = (tab: SearchTab, device: (typeof DEVICES)[number], value: boolean) => {
    update.mutate(
      { id: tab.id, field: device.field, value },
      {
        onSuccess: () => {
          showToast(`${tab.label} ${value ? 'shown' : 'hidden'} on ${device.label.toLowerCase()}.`)
        },
        onError: (err: unknown) => {
          showToast(extractErrorMessage(err), 'error')
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-navy-900">Search tabs</h1>
        <p className="mt-1 text-sm text-stone-500">
          The tabs across the top of the homepage search, and the screens each one shows on.
        </p>
      </div>

      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-start text-xs font-medium text-stone-500">
              <th className="py-2 text-start font-medium">Tab</th>
              {DEVICES.map((device) => (
                <th key={device.field} className="w-28 py-2 text-center font-medium">
                  {device.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabs.map((tab) => (
              <tr
                key={tab.id}
                className={`border-b border-stone-100 last:border-b-0 ${
                  tab.show_on_mobile || tab.show_on_desktop ? '' : 'opacity-45'
                }`}
              >
                <td className="py-3">
                  <span className="block font-medium text-navy-900">{tab.label}</span>
                  <span className="block font-mono text-xs text-stone-400">{tab.key}</span>
                </td>
                {DEVICES.map((device) => (
                  <td key={device.field} className="py-3 text-center">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-stone-300"
                      aria-label={`Show ${tab.label} on ${device.label.toLowerCase()}`}
                      checked={tab[device.field]}
                      onChange={(event) => {
                        setShown(tab, device, event.target.checked)
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <p className="text-xs text-stone-500">
        Mobile means screens under 1024px wide — phones, and most tablets held upright. Desktop is
        everything wider. At least one tab has to stay on for each, so the search always says what
        it is for. If the tab a visitor has open is hidden on their screen, the search opens on the
        first tab that is shown.
      </p>
    </div>
  )
}
