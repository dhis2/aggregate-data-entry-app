import { useQuery } from '@tanstack/react-query'

const queryOpts = {
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
    refetchOnMount: false,
}

// userLookup, unlike /users, is readable by every user
export const useUserDisplayName = (username) => {
    const { data } = useQuery(['userLookup', { id: username }], {
        ...queryOpts,
        enabled: !!username,
    })

    // userLookup also accepts ids, so make sure the match is this username
    const displayName =
        username && data?.username === username ? data.displayName : undefined

    return { username, displayName: displayName || username }
}
