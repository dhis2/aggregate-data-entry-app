import { useConfig } from '@dhis2/app-runtime'
import React from 'react'
import { render } from '../test-utils/index.js'
import CompletionSummary from './completion-summary.jsx'

jest.mock('@dhis2/app-runtime', () => ({
    ...jest.requireActual('@dhis2/app-runtime'),
    useConfig: jest.fn(),
}))

const userLookup = jest.fn(() => ({
    username: 'admin',
    displayName: 'John Traore',
}))

describe('<CompletionSummary />', () => {
    beforeEach(() => {
        jest.useFakeTimers('modern')
        jest.setSystemTime(new Date('2026-11-19T15:00Z').getTime())
        useConfig.mockReturnValue({
            systemInfo: { serverTimeZoneId: 'Etc/UTC', calendar: 'gregory' },
        })
    })

    afterEach(() => {
        jest.useRealTimers()
        jest.clearAllMocks()
    })

    it('shows who completed the form and when', async () => {
        const { findByText } = render(
            <CompletionSummary
                complete
                lastUpdated="2026-11-19T12:00:00.000"
                lastUpdatedBy="admin"
            />,
            { dataForCustomProvider: { userLookup } }
        )

        expect(
            await findByText('Last completed 3 hours ago by John Traore')
        ).toBeInTheDocument()
    })

    it('shows who incompleted the form', async () => {
        const { findByText } = render(
            <CompletionSummary
                complete={false}
                lastUpdated="2026-11-19T12:00:00.000"
                lastUpdatedBy="admin"
            />,
            { dataForCustomProvider: { userLookup } }
        )

        expect(
            await findByText('Last incompleted 3 hours ago by John Traore')
        ).toBeInTheDocument()
    })

    it('shows nothing while the name is loading', () => {
        const { queryByText } = render(
            <CompletionSummary complete lastUpdatedBy="admin" />,
            {
                dataForCustomProvider: {
                    userLookup: () => new Promise(() => null),
                },
            }
        )

        expect(queryByText(/Last completed/)).not.toBeInTheDocument()
    })

    it('shows the username, without a date, when no user matches', async () => {
        const { findByText } = render(
            <CompletionSummary complete lastUpdatedBy="imported" />,
            { dataForCustomProvider: { userLookup: () => null } }
        )

        expect(
            await findByText('Last completed by imported')
        ).toBeInTheDocument()
    })
})
