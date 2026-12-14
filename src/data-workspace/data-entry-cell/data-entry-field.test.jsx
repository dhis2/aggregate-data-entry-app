import { screen } from '@testing-library/react'
import React from 'react'
import { EmbeddedContext, useValueStore } from '../../shared/index.js'
import { render } from '../../test-utils/render.jsx'
import { DataEntryField } from './data-entry-field.jsx'

// the wrapper's sync and validation state isn't what's tested here
jest.mock('./inner-wrapper.jsx', () => ({
    // eslint-disable-next-line react/prop-types
    InnerWrapper: ({ children, active, highlighted, locked, readOnly }) => (
        <div
            data-read-only={String(!!readOnly)}
            data-active={String(!!active)}
            data-highlighted={String(!!highlighted)}
            data-locked={String(!!locked)}
        >
            {children}
        </div>
    ),
}))

jest.mock('./entry-field-input.jsx', () => ({
    EntryFieldInput: () => <input aria-label="entry field" />,
}))

const dataElement = { id: 'de', valueType: 'BOOLEAN' }
const categoryOptionCombo = { id: 'coc' }

const renderField = ({ readOnly }) =>
    render(
        <EmbeddedContext.Provider value={{ readOnly }}>
            <DataEntryField
                dataElement={dataElement}
                categoryOptionCombo={categoryOptionCombo}
            />
        </EmbeddedContext.Provider>
    )

describe('DataEntryField', () => {
    beforeEach(() => {
        // e.g. a count of yes answers in a boolean field
        useValueStore
            .getState()
            .setInitialDataValues({ de: { coc: '12' } }, 'form')
    })

    it('shows the input for its value type when editable', () => {
        renderField({ readOnly: false })
        expect(screen.getByLabelText('entry field')).toBeInTheDocument()
    })

    it('shows the value as text when read-only', () => {
        const { container } = renderField({ readOnly: true })
        expect(screen.queryByLabelText('entry field')).not.toBeInTheDocument()
        expect(screen.getByText('12')).toBeInTheDocument()
        expect(container.querySelector('input')).toBeNull()
    })

    it("doesn't look active, highlighted or locked when read-only", () => {
        const { container } = renderField({ readOnly: true })
        const wrapper = container.querySelector('[data-active]')
        expect(wrapper).toHaveAttribute('data-active', 'false')
        expect(wrapper).toHaveAttribute('data-highlighted', 'false')
        expect(wrapper).toHaveAttribute('data-locked', 'false')
        expect(wrapper).toHaveAttribute('data-read-only', 'true')
    })
})
