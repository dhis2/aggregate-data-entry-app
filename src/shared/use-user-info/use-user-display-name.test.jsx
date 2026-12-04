import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { Wrapper } from '../../test-utils/index.js'
import { useUserDisplayName } from './use-user-display-name.js'

const renderWithLookup = (username, userLookup) =>
    renderHook(() => useUserDisplayName(username), {
        wrapper: ({ children }) => (
            <Wrapper dataForCustomProvider={{ userLookup }}>{children}</Wrapper>
        ),
    })

describe('useUserDisplayName', () => {
    it('resolves the username to the display name', async () => {
        const userLookup = jest.fn(() => ({
            username: 'admin',
            displayName: 'John Traore',
        }))
        const { result } = renderWithLookup('admin', userLookup)

        expect(result.current.loading).toBe(true)
        await waitFor(() =>
            expect(result.current.displayName).toBe('John Traore')
        )
        expect(result.current.loading).toBe(false)
        expect(result.current.username).toBe('admin')
        expect(userLookup).toHaveBeenCalledWith(
            'read',
            expect.objectContaining({ id: 'admin' }),
            expect.anything()
        )
    })

    it('falls back to the username when no user matches', async () => {
        const userLookup = jest.fn(() => null)
        const { result } = renderWithLookup('imported', userLookup)

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.displayName).toBe('imported')
    })

    it('falls back to the username when the lookup fails', async () => {
        const userLookup = jest.fn(() => Promise.reject(new Error('403')))
        const { result } = renderWithLookup('admin', userLookup)

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.displayName).toBe('admin')
    })

    it('ignores a lookup result for a different user', async () => {
        const userLookup = jest.fn(() => ({
            username: 'someone-else',
            displayName: 'Someone Else',
        }))
        const { result } = renderWithLookup('abcdefghijk', userLookup)

        await waitFor(() => expect(userLookup).toHaveBeenCalled())
        expect(result.current.displayName).toBe('abcdefghijk')
    })

    it('does not look up an empty username', () => {
        const userLookup = jest.fn()
        const { result } = renderWithLookup(undefined, userLookup)

        expect(userLookup).not.toHaveBeenCalled()
        expect(result.current.displayName).toBeUndefined()
        expect(result.current.loading).toBe(false)
    })
})
