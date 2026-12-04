import i18n from '@dhis2/d2-i18n'
import { useQuery } from '@tanstack/react-query'

const queryOpts = {
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
    refetchOnMount: false,
}

// userLookup, unlike /users, is readable by every user
export const useUserDisplayName = (username) => {
    const { data, status, fetchStatus } = useQuery(
        ['userLookup', { id: username }],
        {
            ...queryOpts,
            enabled: !!username,
        }
    )

    // userLookup also accepts ids, so make sure the match is this username
    const displayName =
        username && data?.username === username ? data.displayName : undefined

    return {
        label: displayName
            ? i18n.t('{{- name}} ({{- username}})', {
                  name: displayName,
                  username,
              })
            : username,
        // fetchStatus is still idle on the first render, before fetching
        loading: !!username && status === 'loading' && fetchStatus !== 'paused',
    }
}
