import { formatReadOnlyValue } from './read-only-value.jsx'

const options = [
    { code: 'A', displayName: 'Option A' },
    { code: 'B', displayName: 'Option B' },
]

describe('formatReadOnlyValue', () => {
    it.each([
        ['true', 'BOOLEAN', 'Yes'],
        ['false', 'BOOLEAN', 'No'],
        ['true', 'TRUE_ONLY', 'Yes'],
        // a count of yes answers
        ['12', 'BOOLEAN', '12'],
        ['2024-01-05T10:30:00.000', 'DATETIME', '2024-01-05 10:30'],
        ['2024-01-05', 'DATE', '2024-01-05'],
        ['3.5', 'NUMBER', '3.5'],
        ['', 'NUMBER', ''],
        [undefined, 'TEXT', ''],
    ])('shows %s of type %s as %s', (value, valueType, expected) => {
        expect(formatReadOnlyValue({ value, valueType })).toBe(expected)
    })

    it('shows options by name', () => {
        expect(
            formatReadOnlyValue({ value: 'B', valueType: 'TEXT', options })
        ).toBe('Option B')
        expect(
            formatReadOnlyValue({
                value: 'A,B',
                valueType: 'MULTI_TEXT',
                options,
            })
        ).toBe('Option A, Option B')
    })

    it('shows a value that is no option, such as a total, as it came', () => {
        expect(
            formatReadOnlyValue({ value: '7', valueType: 'INTEGER', options })
        ).toBe('7')
    })
})
