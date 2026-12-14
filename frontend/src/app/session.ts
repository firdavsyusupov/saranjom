// Who is logged in, shared through TanStack Query so every part of the app sees the same answer.
import { queryOptions, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api, ApiError, type Me, type Permission } from './api'

export const meQuery = queryOptions({
  queryKey: ['me'],
  // null means logged out; any other failure (server down) stays an error, shown with a retry
  queryFn: async (): Promise<Me | null> => {
    try {
      return await api<Me>('/auth/me')
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null
      throw e
    }
  },
  staleTime: Infinity,
  retry: false,
})

export const useMe = () => useQuery(meQuery)

// Where a visitor came from, for links shared with ?from= (saranjom.uz/?from=kanal1): only letters,
// digits, - and _, so nothing else a link carries ends up in the server's log.
const source = new URLSearchParams(location.search).get('from')?.replace(/[^\w-]/g, '').slice(0, 32)

// Whether this server has a demo company anyone may look around (the landing page and the login
// screen's button). Asked once per page load, so it also carries the visitor's source.
// shortcut: sources are counted from the API's access log, which a deploy clears; store them in the
// database when paid channels need comparing over weeks.
export const demoQuery = queryOptions({
  queryKey: ['demo'],
  queryFn: () =>
    api<{ available: boolean }>(`/auth/demo${source ? `?from=${source}` : ''}`)
      .then((d) => d.available)
      .catch(() => false),
  staleTime: Infinity,
  retry: false,
})

// Into the demo company as its guest (the landing page and the login screen both offer it).
export async function enterDemo(qc: QueryClient) {
  await api('/auth/demo', {})
  qc.setQueryData(meQuery.queryKey, await api<Me>('/auth/me'))
}

export function useLogout() {
  const qc = useQueryClient()
  return async () => {
    await api('/auth/logout', {}).catch(() => {})
    // Mark logged out first: the screen is watching this entry, so it switches to the login now.
    // (Clearing the whole cache first would detach the screen from it and leave the old user showing.)
    qc.setQueryData(meQuery.queryKey, null)
    // then forget everything else that belonged to this user
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== meQuery.queryKey[0] })
  }
}

// What the logged-in person's role allows: screens hide what it doesn't (the server refuses it anyway)
export function useCan() {
  const me = useMe().data
  return (p: Permission) => !!me?.permissions.includes(p)
}
