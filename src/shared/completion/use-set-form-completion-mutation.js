import { useAlert, useConfig, useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { useQueryClient } from '@tanstack/react-query'
import { getNowInCalendarString } from '../date/index.js'
import { useWriteMutation } from '../embedded/index.js'
import { useDataValueSetQueryKey } from '../use-data-value-set/index.js'
import { useUsername } from '../use-user-info/use-user-info.js'
import { mutationKeys } from './mutation-key-factory.js'
import useSetFormCompletionMutationKey from './use-set-form-completion-mutation-key.js'

const MUTATION_SET_FORM_COMPLETION = {
    resource: 'dataEntry/dataSetCompletion',
    type: 'create',
    data: ({
        ds: dataSetId,
        pe: periodId,
        ou: orgUnitId,
        cc: categoryComboId,
        cp: categoryOptionIds,
        completed,
    }) => {
        return {
            dataSet: dataSetId,
            period: periodId,
            orgUnit: orgUnitId,
            attribute: {
                combo: categoryComboId,
                options: categoryOptionIds?.split(';'),
            },
            completed,
        }
    },
}

const createMutateFn = (engine) =>
    function mutateFn(variables) {
        const { mutationKey } = this
        const { params } = mutationKey[1]
        return engine.mutate(MUTATION_SET_FORM_COMPLETION, {
            variables: { ...params, ...variables },
        })
    }

export function useSetFormCompletionMutation() {
    const queryClient = useQueryClient()
    const engine = useDataEngine()
    const mutationFn = createMutateFn(engine)

    const { show: showErrorAlert } = useAlert((message) => message, {
        critical: true,
    })

    const dataValueSetQueryKey = useDataValueSetQueryKey()
    const mutationKey = useSetFormCompletionMutationKey()
    const { data: userInfo } = useUsername()
    const { systemInfo = {} } = useConfig()
    const { serverTimeZoneId: timezone = 'Etc/UTC' } = systemInfo

    return useWriteMutation(mutationFn, {
        // retry: 0, // @TODO: Is this correct?
        mutationKey,
        onMutate: async ({ completed: complete }) => {
            // Cancel any outgoing refetches (so they don't overwrite our optimistic delete)
            await queryClient.cancelQueries(dataValueSetQueryKey)

            // Snapshot the previous value
            const previousDataValueSet =
                queryClient.getQueryData(dataValueSetQueryKey)

            // Optimistically overwrite the completion status
            queryClient.setQueryData(dataValueSetQueryKey, () => ({
                ...previousDataValueSet,
                completeStatus: {
                    ...previousDataValueSet?.completeStatus,
                    complete,
                    lastUpdatedBy: userInfo?.username,
                    lastUpdated: getNowInCalendarString({
                        calendar: 'gregory',
                        timezone,
                        long: true,
                    }),
                },
            }))

            const context = {
                complete,
                previousDataValueSet,
                dataValueSetQueryKey,
            }

            return context
        },
        onError: (event, _, context) => {
            const alertMessage = i18n.t(
                'Something went wrong while setting the form\'s completion to "{{completed}}": {{errorMessage}}',
                {
                    completed: context.complete,
                    errorMessage: event.message,
                    nsSeparator: '-:-',
                }
            )

            showErrorAlert(alertMessage)

            queryClient.setQueryData(
                context.dataValueSetQueryKey,
                // need to use object as "undefined" won't set any data
                context.previousDataValueSet || {}
            )
        },
    })
}

export function setCompletionMutationDefaults(queryClient, engine) {
    queryClient.setMutationDefaults(mutationKeys.complete(), {
        mutationFn: createMutateFn(engine),
    })
}
