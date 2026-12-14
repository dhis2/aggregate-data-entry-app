import i18n from '@dhis2/d2-i18n'
import { Button, Tooltip } from '@dhis2/ui'
import { useIsMutating } from '@tanstack/react-query'
import PropTypes from 'prop-types'
import React from 'react'
import useRightHandPanelContext from '../right-hand-panel/use-right-hand-panel-context.js'
import {
    useConnectionStatus,
    useDataValueSet,
    useDataValueSetQueryKey,
    useLockedContext,
    validationResultsSidebarId,
    useValidationStore,
} from '../shared/index.js'
import CompleteButton from './complete-button.jsx'
import CompletionSummary from './completion-summary.jsx'
import ErrorSummary from './error-summary.jsx'
import FormExpiryInfo from './form-expiry-info.jsx'
import styles from './main-tool-bar.module.css'

function ValidationButtonTooltip({ validateDisabled, offline, children }) {
    if (!validateDisabled) {
        return children
    }

    const tooltipContent = offline
        ? i18n.t('Validation is not available offline')
        : i18n.t('Validation is not available while changes are pending')

    return (
        <div className={styles.tooltipToolbarItem}>
            <Tooltip content={tooltipContent}>{children}</Tooltip>
        </div>
    )
}

ValidationButtonTooltip.propTypes = {
    children: PropTypes.any.isRequired,
    offline: PropTypes.bool,
    validateDisabled: PropTypes.bool,
}

export default function MainToolBar() {
    const rightHandPanel = useRightHandPanelContext()
    const queryKey = useDataValueSetQueryKey()
    const { locked } = useLockedContext()
    const activeMutations = useIsMutating({
        mutationKey: queryKey,
    })
    const { offline } = useConnectionStatus()
    const validateDisabled = offline || activeMutations > 0
    const { data } = useDataValueSet()

    const setValidationToRefresh = useValidationStore(
        (store) => store.setValidationToRefresh
    )
    const setValidationHasRun = useValidationStore(
        (store) => store.setValidationHasRun
    )

    const validate = () => {
        setValidationHasRun(true)
        if (rightHandPanel.id === validationResultsSidebarId) {
            setValidationToRefresh(true)
        } else {
            rightHandPanel.show(validationResultsSidebarId)
        }
    }

    return (
        <div className={styles.container}>
            <ValidationButtonTooltip
                validateDisabled={validateDisabled}
                offline={offline}
            >
                <Button
                    small
                    disabled={validateDisabled}
                    className={styles.toolbarItem}
                    onClick={validate}
                >
                    {i18n.t('Run validation')}
                </Button>
            </ValidationButtonTooltip>
            <div className={styles.toolbarItem}>
                <CompleteButton disabled={locked} />
            </div>
            <ErrorSummary />
            <FormExpiryInfo />
            {data?.completeStatus?.lastUpdatedBy && (
                <CompletionSummary
                    complete={!!data.completeStatus.complete}
                    lastUpdated={data.completeStatus.lastUpdated}
                    lastUpdatedBy={data.completeStatus.lastUpdatedBy}
                />
            )}
        </div>
    )
}
