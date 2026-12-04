import i18n from '@dhis2/d2-i18n'
import { IconInfo16, Tooltip, colors } from '@dhis2/ui'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import { useDateText, useUserDisplayName } from '../shared/index.js'
import styles from './completion-summary.module.css'
import toolbarStyles from './main-tool-bar.module.css'

const getSummaryText = ({ complete, name, date }) => {
    if (date) {
        return complete
            ? i18n.t('Last completed by {{- name}} on {{- date}}', {
                  name,
                  date,
              })
            : i18n.t('Last incompleted by {{- name}} on {{- date}}', {
                  name,
                  date,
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
    const { username, displayName, loading } = useUserDisplayName(lastUpdatedBy)
    const date = useDateText(lastUpdated)

    if (loading) {
        return null
    }

    const text = (
        <span>{getSummaryText({ complete, name: displayName, date })}</span>
    )

    return (
        <span
            className={cx(styles.completionSummary, toolbarStyles.toolbarItem)}
        >
            <span className={styles.icon}>
                <IconInfo16 color={colors.grey700} />
            </span>

            {displayName === username ? (
                text
            ) : (
                <Tooltip content={`${displayName} (${username})`}>
                    {text}
                </Tooltip>
            )}
        </span>
    )
}

CompletionSummary.propTypes = {
    lastUpdatedBy: PropTypes.string.isRequired,
    complete: PropTypes.bool,
    lastUpdated: PropTypes.string,
}
