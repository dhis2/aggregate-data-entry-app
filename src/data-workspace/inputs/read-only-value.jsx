import i18n from '@dhis2/d2-i18n'
import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import {
    VALUE_TYPES,
    selectors,
    useMetadata,
    useValueStore,
} from '../../shared/index.js'
import styles from './inputs.module.css'

const isNumber = (value) => value !== '' && Number.isFinite(Number(value))

const booleanLabels = () => ({ true: i18n.t('Yes'), false: i18n.t('No') })

// a stored value reads as in its input; anything else (e.g. a count of yes
// answers, a total of option scores) as it came
export const formatReadOnlyValue = ({ value, valueType, options }) => {
    if (!value) {
        return ''
    }
    if (options) {
        const codes = valueType === 'MULTI_TEXT' ? value.split(',') : [value]
        const names = codes.map(
            (code) =>
                options.find((option) => option?.code === code)?.displayName
        )
        return names.every(Boolean) ? names.join(', ') : value
    }
    if (
        valueType === VALUE_TYPES.BOOLEAN ||
        valueType === VALUE_TYPES.TRUE_ONLY
    ) {
        return booleanLabels()[value] ?? value
    }
    if (valueType === VALUE_TYPES.DATETIME) {
        // 2024-01-05T10:30:00.000 as 2024-01-05 10:30
        return value.replace(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}).*$/, '$1 $2')
    }
    return value
}

/*
 * What an embedding app passed, as text. Its values can be totals whatever
 * the field's type, so they aren't shown in the field's input, and as
 * nothing can be edited nothing is validated.
 */
export const ReadOnlyValue = ({ dataElement, cocId }) => {
    const { data: metadata } = useMetadata()
    const value = useValueStore((state) =>
        state.getInitialDataValue({
            dataElementId: dataElement.id,
            categoryOptionComboId: cocId,
        })
    )
    const options =
        dataElement.optionSet &&
        selectors.getOptionSetById(metadata, dataElement.optionSet.id)?.options

    return (
        <div
            data-test="dhis2-dataentryapp-readonlyvalue"
            className={cx(styles.readOnlyValue, {
                [styles.alignToEnd]: isNumber(value ?? ''),
            })}
        >
            {formatReadOnlyValue({
                value,
                valueType: dataElement.valueType,
                options,
            })}
        </div>
    )
}

ReadOnlyValue.propTypes = {
    cocId: PropTypes.string.isRequired,
    dataElement: PropTypes.shape({
        id: PropTypes.string.isRequired,
        optionSet: PropTypes.shape({ id: PropTypes.string }),
        valueType: PropTypes.string,
    }).isRequired,
}
