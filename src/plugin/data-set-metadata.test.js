import { fetchDataSetMetadata } from './data-set-metadata.js'

const response = {
    dataSet: {
        id: 'ds',
        categoryCombo: { id: 'attributeCombo' },
        indicators: ['ind1'],
        sections: [{ id: 's1', indicators: ['ind2'] }],
        dataSetElements: [
            { dataElement: { id: 'de1' }, categoryCombo: { id: 'override' } },
            { dataElement: { id: 'de2' } },
        ],
    },
    dataElements: [
        {
            id: 'de1',
            categoryCombo: { id: 'combo1' },
            optionSet: { id: 'os1' },
        },
        { id: 'de2', categoryCombo: { id: 'combo1' } },
    ],
    indicators: [{ id: 'ind1' }, { id: 'ind2' }],
    categoryCombos: [
        { id: 'combo1', categories: ['cat1'] },
        { id: 'attributeCombo', categories: ['cat2'] },
    ],
    optionSets: [{ id: 'os1' }],
    categories: [
        { id: 'cat1', categoryOptions: ['co1'] },
        { id: 'cat2', categoryOptions: ['co2'] },
    ],
    categoryOptions: [{ id: 'co1' }, { id: 'co2' }],
}

const fakeEngine = () => {
    const queries = []
    return {
        queries,
        query: jest.fn(async (query) => {
            queries.push(query)
            return Object.fromEntries(
                Object.keys(query).map((name) => {
                    const list = name.replace(/_\d+$/, '')
                    return [
                        name,
                        name === 'dataSet'
                            ? response.dataSet
                            : { [list]: response[list] },
                    ]
                })
            )
        }),
    }
}

describe('fetchDataSetMetadata', () => {
    it('fetches everything the data set refers to, shaped like dataEntry/metadata', async () => {
        const engine = fakeEngine()
        const metadata = await fetchDataSetMetadata(engine, 'ds')

        expect(metadata).toEqual({
            dataSets: [response.dataSet],
            dataElements: response.dataElements,
            indicators: response.indicators.map((indicator) => ({
                ...indicator,
                explodedNumerator: null,
                explodedDenominator: null,
            })),
            categoryCombos: response.categoryCombos,
            categories: response.categories,
            categoryOptions: response.categoryOptions,
            optionSets: response.optionSets,
        })

        const filters = Object.assign(
            {},
            ...engine.queries.flatMap((query) =>
                Object.entries(query).map(([name, { params }]) => ({
                    [name]: params.filter,
                }))
            )
        )
        expect(filters).toEqual({
            dataSet: undefined,
            dataElements_0: 'id:in:[de1,de2]',
            indicators_0: 'id:in:[ind1,ind2]',
            categoryCombos_0: 'id:in:[attributeCombo,combo1,override]',
            optionSets_0: 'id:in:[os1]',
            categories_0: 'id:in:[cat1,cat2]',
            categoryOptions_0: 'categories.id:in:[cat1,cat2]',
        })
    })

    it('does not ask for lists without ids', async () => {
        const engine = fakeEngine()
        engine.query.mockImplementationOnce(async () => ({
            dataSet: {
                ...response.dataSet,
                indicators: [],
                sections: [],
            },
        }))
        const metadata = await fetchDataSetMetadata(engine, 'ds')

        expect(metadata.indicators).toEqual([])
        expect(engine.queries.some((query) => 'indicators_0' in query)).toBe(
            false
        )
    })

    it('fills in constants and org unit group sizes, as dataEntry/metadata does', async () => {
        const engine = fakeEngine()
        const indicators = [
            {
                id: 'ind1',
                numerator: '#{de1}*C{constantAaa}+OUG{groupAaaaaa}',
                denominator: 'C{missingAaaa}',
            },
            { id: 'ind2', numerator: '#{de2}', denominator: '1' },
        ]
        engine.query.mockImplementation(async (query) => {
            engine.queries.push(query)
            return Object.fromEntries(
                Object.keys(query).map((name) => {
                    if (name === 'dataSet') {
                        return [name, response.dataSet]
                    }
                    if (name === 'indicators_0') {
                        return [name, { indicators }]
                    }
                    if (name === 'constants_0') {
                        return [
                            name,
                            { constants: [{ id: 'constantAaa', value: 2.5 }] },
                        ]
                    }
                    if (name === 'groupAaaaaa') {
                        return [name, { pager: { total: 12 } }]
                    }
                    return [name, { [name]: response[name] }]
                })
            )
        })

        const metadata = await fetchDataSetMetadata(engine, 'ds')

        expect(metadata.indicators).toEqual([
            {
                ...indicators[0],
                explodedNumerator: '#{de1}*2.5+12',
                explodedDenominator: '0',
            },
            {
                ...indicators[1],
                explodedNumerator: '#{de2}',
                explodedDenominator: '1',
            },
        ])
        const filterOf = (name) =>
            engine.queries.find((query) => name in query)[name].params.filter
        expect(filterOf('constants_0')).toBe('id:in:[constantAaa,missingAaaa]')
        expect(filterOf('groupAaaaaa')).toBe(
            'organisationUnitGroups.id:eq:groupAaaaaa'
        )
    })

    it('splits long id lists so the URL stays short enough', async () => {
        const ids = Array.from({ length: 450 }, (_, i) => `de${i}`)
        const engine = fakeEngine()
        engine.query.mockImplementation(async (query) => {
            engine.queries.push(query)
            return Object.fromEntries(
                Object.entries(query).map(([name, { params }]) => {
                    if (name === 'dataSet') {
                        return [
                            name,
                            {
                                ...response.dataSet,
                                dataSetElements: ids.map((id) => ({
                                    dataElement: { id },
                                })),
                            },
                        ]
                    }
                    const list = name.replace(/_\d+$/, '')
                    const asked = params.filter.match(/\[(.*)\]/)[1].split(',')
                    return [
                        name,
                        {
                            [list]:
                                list === 'dataElements'
                                    ? asked.map((id) => ({ id }))
                                    : response[list],
                        },
                    ]
                })
            )
        })

        const metadata = await fetchDataSetMetadata(engine, 'ds')

        expect(metadata.dataElements.map(({ id }) => id)).toEqual(ids)
        const dataElementQueries = engine.queries
            .flatMap(Object.keys)
            .filter((name) => name.startsWith('dataElements_'))
        expect(dataElementQueries).toEqual([
            'dataElements_0',
            'dataElements_1',
            'dataElements_2',
        ])
    })
})
