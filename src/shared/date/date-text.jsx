import { useConfig, useTimeZoneConversion } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import PropTypes from 'prop-types'
import React from 'react'
import { convertFromIso8601ToString } from './date-utils.js'

const formatDate = ({
    dateString,
    dateFormat = 'yyyy-mm-dd',
    includeTimeZone = false,
}) => {
    if (!dateString) {
        return ''
    }
    // the returned date includes seconds/ms and we want to simplify to just show date and HH:MM
    const year = dateString.substring(0, 4)
    const month = dateString.substring(5, 7)
    const day = dateString.substring(8, 10)
    const minutes = dateString.substring(11, 13)
    const seconds = dateString.substring(14, 16)

    const timeZone = Intl.DateTimeFormat()?.resolvedOptions()?.timeZone

    if (dateFormat.toLowerCase() === 'dd-mm-yyyy') {
        return `${day}-${month}-${year} ${minutes}:${seconds} ${
            includeTimeZone && timeZone ? '(' + timeZone + ')' : ''
        }`
    }
    return `${year}-${month}-${day} ${minutes}:${seconds} ${
        includeTimeZone && timeZone ? '(' + timeZone + ')' : ''
    }`
}

// expects an ISO date in server time; null if missing or unparsable
export const useDateText = (date, { includeTimeZone } = {}) => {
    const { systemInfo = {} } = useConfig()
    const { calendar = 'gregory', dateFormat } = systemInfo
    const { fromServerDate } = useTimeZoneConversion()

    if (!date || Number.isNaN(new Date(date).getTime())) {
        return null
    }

    const dateClient = fromServerDate(date)
    const inSystemCalendarDateString = convertFromIso8601ToString(
        dateClient.getClientZonedISOString(),
        calendar
    )

    return formatDate({
        dateString: inSystemCalendarDateString,
        dateFormat,
        includeTimeZone,
    }).trim()
}

export const DateText = ({ date, includeTimeZone }) => {
    const text = useDateText(date, { includeTimeZone })

    if (text === null) {
        return <span>{i18n.t('Invalid date ({{date}})', { date })}</span>
    }

    return <span>{text}</span>
}

DateText.propTypes = {
    date: PropTypes.string,
    includeTimeZone: PropTypes.bool,
}
