import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { useValueStore } from '../../shared/index.js'
import { focusNext, focusPrev } from '../focus-utils/index.js'
import { ReadOnlyValue } from './read-only-value.jsx'

jest.mock('../focus-utils/index.js', () => ({
    focusNext: jest.fn(),
    focusPrev: jest.fn(),
}))

describe('ReadOnlyValue', () => {
    beforeEach(() => {
        useValueStore
            .getState()
            .setInitialDataValues({ de: { coc: '12' } }, 'form')
        render(<ReadOnlyValue dataElement={{ id: 'de' }} cocId="coc" />)
    })

    afterEach(jest.clearAllMocks)

    it('shows the value as it came', () => {
        expect(screen.getByText('12')).toBeInTheDocument()
    })

    it('can be reached by keyboard and moves on like data entry', async () => {
        await userEvent.tab()
        expect(screen.getByText('12')).toHaveFocus()

        await userEvent.keyboard('{ArrowDown}')
        await userEvent.keyboard('{Enter}')
        expect(focusNext).toHaveBeenCalledTimes(2)

        await userEvent.keyboard('{ArrowUp}')
        expect(focusPrev).toHaveBeenCalledTimes(1)
    })
})
