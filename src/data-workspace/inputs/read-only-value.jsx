import cx from 'classnames'
import PropTypes from 'prop-types'
import React from 'react'
import { useValueStore } from '../../shared/index.js'
import { focusNext, focusPrev } from '../focus-utils/index.js'
import styles from './inputs.module.css'

const isNumber = (value) => value !== '' && Number.isFinite(Number(value))

// moves between cells like data entry does, without making them active
const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault()
        focusNext()
    } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        focusPrev()
    }
}

// shows what the embedding app passed, e.g. a count of yes answers
export const ReadOnlyValue = ({ dataElement, cocId }) => {
    const value =
        useValueStore((state) =>
            state.getInitialDataValue({
                dataElementId: dataElement.id,
                categoryOptionComboId: cocId,
            })
        ) ?? ''

    return (
        <div
            data-test="dhis2-dataentryapp-readonlyvalue"
            tabIndex={0}
            onKeyDown={onKeyDown}
            className={cx(styles.readOnlyValue, {
                [styles.alignToEnd]: isNumber(value),
            })}
        >
            {value}
        </div>
    )
}

ReadOnlyValue.propTypes = {
    cocId: PropTypes.string.isRequired,
    dataElement: PropTypes.shape({ id: PropTypes.string.isRequired })
        .isRequired,
}
