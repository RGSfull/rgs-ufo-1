import useSWR from 'swr'
const fetcher = (u: string) => fetch(u, { cache: 'no-store' }).then(r => r.json())

export function useMessages(threadId: string | null) {
  const key = threadId ? `/api/messages?threadId=${encodeURIComponent(threadId)}` : null
  const { data, error, isLoading, mutate } = useSWR(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
  })
  return { key, items: data?.items ?? [], error, isLoading, mutate }
}
