import { render, screen } from '@testing-library/react'
import React from 'react'
import PluginEntry from './index.jsx'

jest.mock('../plugin-legacy-custom-forms/index.jsx', () => ({
    __esModule: true,
    default: () => <p>legacy custom form</p>,
}))

jest.mock('./data-workspace-plugin.jsx', () => ({
    DataWorkspacePlugin: () => <p>data workspace</p>,
}))

const legacyProps = {
    dataSetId: 'ds',
    orgUnitId: 'ou',
    periodId: '202401',
    htmlCode: '<p></p>',
}

describe('PluginEntry', () => {
    it('shows a legacy custom form by default', () => {
        render(<PluginEntry {...legacyProps} />)
        expect(screen.getByText('legacy custom form')).toBeInTheDocument()
    })

    it('shows the data workspace in DATA_WORKSPACE mode', async () => {
        render(
            <PluginEntry
                pluginMode="DATA_WORKSPACE"
                dataSetId="ds"
                orgUnitId="ou"
                periodId="202401"
                dataValues={{ dataValues: [] }}
            />
        )
        expect(await screen.findByText('data workspace')).toBeInTheDocument()
    })

    it('waits for the props of its mode', () => {
        render(
            <PluginEntry
                pluginMode="DATA_WORKSPACE"
                dataSetId="ds"
                orgUnitId="ou"
                periodId="202401"
            />
        )
        expect(screen.getByRole('progressbar')).toBeInTheDocument()
        expect(screen.queryByText('data workspace')).not.toBeInTheDocument()
    })

    it('waits for a data set', () => {
        render(<PluginEntry {...legacyProps} dataSetId={undefined} />)
        expect(screen.getByRole('progressbar')).toBeInTheDocument()
    })
})
