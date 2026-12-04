import { useConfig } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { Tooltip, IconFlag16, colors } from '@dhis2/ui'
import React from 'react'
import {
    getRelativeTime,
    DateText,
    useUserDisplayName,
} from '../../shared/index.js'
import FollowUpButton from './basic-information-follow-up-button.jsx'
import styles from './basic-information.module.css'
import ItemPropType from './item-prop-type.js'

const BasicInformation = ({ item }) => {
    const { systemInfo = {} } = useConfig()
    const { serverTimeZoneId: timezone = 'Etc/UTC' } = systemInfo
    const { username, displayName, loading } = useUserDisplayName(item.storedBy)

    // if item.lastUpdated is "undefined", getRelativeTime returns null
    // and this will not be displayed
    const timeAgo = getRelativeTime({
        startDate: item.lastUpdated,
        calendar: 'gregory',
        timezone,
    })

    return (
        <div className={styles.unit}>
            <h1 className={styles.title}>
                {item.displayFormName}
                {item.categoryOptionComboName &&
                    ` | ${item.categoryOptionComboName}`}
            </h1>
            {item?.isIndicator ? (
                <ul className={styles.elements}>
                    {item.description && (
                        <li>
                            {i18n.t('Description: {{- description}}', {
                                description: item.description,
                                nsSeparator: '-:-',
                            })}
                        </li>
                    )}
                </ul>
            ) : (
                <>
                    <ul className={styles.elements}>
                        {item.description && (
                            <li>
                                {i18n.t('Description: {{- description}}', {
                                    description: item.description,
                                    nsSeparator: '-:-',
                                })}
                            </li>
                        )}
                        {item.code && (
                            <li>
                                {i18n.t('Code: {{code}}', {
                                    code: item.code,
                                    nsSeparator: '-:-',
                                })}
                            </li>
                        )}
                        <li>
                            {i18n.t('Data element ID: {{id}}', {
                                id: item.dataElement,
                                nsSeparator: '-:-',
                            })}
                        </li>
                        <li>
                            {i18n.t('Category option combo ID: {{id}}', {
                                id: item.categoryOptionCombo,
                                nsSeparator: '-:-',
                            })}
                        </li>
                        <li>
                            {item.lastUpdated && !loading && (
                                <Tooltip
                                    content={
                                        <>
                                            {displayName !== username && (
                                                <div>{`${displayName} (${username})`}</div>
                                            )}
                                            <div>
                                                <DateText
                                                    date={item.lastUpdated}
                                                />
                                            </div>
                                        </>
                                    }
                                >
                                    {i18n.t(
                                        'Last updated {{- timeAgo}} by {{- name}}',
                                        {
                                            timeAgo,
                                            name: displayName,
                                        }
                                    )}
                                </Tooltip>
                            )}
                        </li>

                        {item.followUp ? (
                            <li className={styles.markedForFollowup}>
                                <IconFlag16 color={colors.yellow700} />
                                {i18n.t('Marked for follow-up')}
                            </li>
                        ) : null}
                    </ul>
                    <FollowUpButton item={item} />
                </>
            )}
        </div>
    )
}

BasicInformation.propTypes = {
    item: ItemPropType.isRequired,
}

export default BasicInformation
