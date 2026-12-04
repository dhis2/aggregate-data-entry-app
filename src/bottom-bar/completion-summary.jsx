import { useConfig } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { IconInfo16, Tooltip, colors } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import {
    DateText,
    getRelativeTime,
    useUserDisplayName,
} from '../shared/index.js'
import styles from './completion-summary.module.css'
import toolbarStyles from './main-tool-bar.module.css'

const getSummaryText = ({ complete, name, timeAgo }) => {
    if (timeAgo) {
        return complete
            ? i18n.t('Last completed {{- timeAgo}} by {{- name}}', {
                  timeAgo,
                  name,
              })
            : i18n.t('Last incompleted {{- timeAgo}} by {{- name}}', {
                  timeAgo,
                  name,
              })
    }

    return complete
        ? i18n.t('Last completed by {{-username}}', { username: name })
        : i18n.t('Last incompleted by {{-username}}', { username: name })
}

export default function CompletionSummary({
    complete,
    lastUpdated,
    lastUpdatedBy,
}) {
    const { systemInfo = {} } = useConfig()
    const { serverTimeZoneId: timezone = 'Etc/UTC' } = systemInfo
    const { username, displayName, loading } = useUserDisplayName(lastUpdatedBy)

    const timeAgo = getRelativeTime({
        startDate: lastUpdated,
        calendar: 'gregory',
        timezone,
    })

    if (loading) {
        return null
    }

    const tooltipContent = (
        <>
            {displayName !== username && (
                <div>{`${displayName} (${username})`}</div>
            )}
            {lastUpdated && (
                <div>
                    <DateText date={lastUpdated} />
                </div>
            )}
        </>
    )
    const hasTooltip = displayName !== username || !!lastUpdated

    const text = (
        <span>{getSummaryText({ complete, name: displayName, timeAgo })}</span>
    )

    return (
        <span
            className={cx(styles.completionSummary, toolbarStyles.toolbarItem)}
        >
            <span className={styles.icon}>
                <IconInfo16 color={colors.grey700} />
            </span>

            {hasTooltip ? (
                <Tooltip content={tooltipContent}>{text}</Tooltip>
            ) : (
                text
            )}
        </span>
    )
}

CompletionSummary.propTypes = {
    lastUpdatedBy: PropTypes.string.isRequired,
    complete: PropTypes.bool,
    lastUpdated: PropTypes.string,
}
