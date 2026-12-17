// one data set's metadata, shaped like dataEntry/metadata (that one skips
// data sets the user can only read)

// the fields of DefaultDataSetMetadataExportService in dhis2-core, so the
// presets follow the server's version like dataEntry/metadata does
const FIELDS_SECTIONS =
    ':simple,displayOptions,dataElements~pluck[id],indicators~pluck[id],' +
    'greyedFields[dataElement[id],categoryOptionCombo[id]]'

const FIELDS_DATA_SETS =
    ':simple,categoryCombo[id],formType,dataEntryForm[id],' +
    'dataInputPeriods[period,openingDate,closingDate],indicators~pluck[id],' +
    'compulsoryDataElementOperands[dataElement[id],categoryOptionCombo[id]],' +
    `sections[${FIELDS_SECTIONS}],` +
    'dataSetElements[dataElement[id],categoryCombo[id]],organisationUnits~pluck[id]'

const FIELDS_DATA_ELEMENTS =
    ':identifiable,displayName,displayShortName,displayFormName,' +
    'zeroIsSignificant,valueType,aggregationType,categoryCombo[id],' +
    'optionSet[id],commentOptionSet,description'

const FIELDS_INDICATORS = ':simple,indicatorType[factor]'

// with option combos for the attribute combo too, so the default combo can't
// miss its own
const FIELDS_CATEGORY_COMBOS =
    ':simple,isDefault,categories~pluck[id],' +
    'categoryOptionCombos[id,code,name,displayName,categoryOptions~pluck[id]]'

const FIELDS_CATEGORIES = ':simple,categoryOptions~pluck[id]'

const FIELDS_CATEGORY_OPTIONS = ':simple,organisationUnits~pluck[id]'

const FIELDS_OPTION_SETS = ':simple,options[id,code,displayName]'

const unique = (ids) => [...new Set(ids.filter(Boolean))]

// long id lists go over the server's URL limit (about 650 ids)
const CHUNK_SIZE = 200

const chunk = (ids) =>
    Array.from({ length: Math.ceil(ids.length / CHUNK_SIZE) }, (_, i) =>
        ids.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
    )

const queryLists = async (engine, lists) => {
    const queries = Object.entries(lists).flatMap(
        ([resource, { ids, fields, filterBy = 'id' }]) =>
            chunk(ids).map((part, i) => [
                `${resource}_${i}`,
                {
                    resource,
                    params: {
                        paging: false,
                        fields,
                        filter: `${filterBy}:in:[${part.join(',')}]`,
                    },
                },
            ])
    )
    const response = queries.length
        ? await engine.query(Object.fromEntries(queries))
        : {}
    return Object.fromEntries(
        Object.keys(lists).map((name) => [
            name,
            queries
                .filter(([key]) => key.startsWith(`${name}_`))
                .flatMap(([key]) => response[key]?.[name] ?? []),
        ])
    )
}

const CONSTANT = /C\{(\w{11})\}/g
const ORG_UNIT_GROUP = /OUG\{(\w{11})\}/g

const idsIn = (expressions, pattern) =>
    unique(
        expressions.flatMap((expression) =>
            [...(expression ?? '').matchAll(pattern)].map(([, id]) => id)
        )
    )

const countOrgUnitGroupMembers = async (engine, ids) => {
    if (!ids.length) {
        return {}
    }
    const response = await engine.query(
        Object.fromEntries(
            ids.map((id) => [
                id,
                {
                    resource: 'organisationUnits',
                    params: {
                        filter: `organisationUnitGroups.id:eq:${id}`,
                        fields: 'id',
                        pageSize: 1,
                    },
                },
            ])
        )
    )
    return Object.fromEntries(ids.map((id) => [id, response[id]?.pager?.total]))
}

// legacy custom forms read these; the server fills them in for dataEntry/metadata
const explodeIndicators = async (engine, indicators) => {
    const expressions = indicators.flatMap((i) => [i.numerator, i.denominator])
    const [{ constants }, memberCounts] = await Promise.all([
        queryLists(engine, {
            constants: {
                ids: idsIn(expressions, CONSTANT),
                fields: 'id,value',
            },
        }),
        countOrgUnitGroupMembers(engine, idsIn(expressions, ORG_UNIT_GROUP)),
    ])
    const values = Object.fromEntries(constants.map((c) => [c.id, c.value]))
    const explode = (expression) =>
        expression
            ? expression
                  .replace(CONSTANT, (_, id) => String(values[id] ?? 0))
                  .replace(ORG_UNIT_GROUP, (_, id) =>
                      String(memberCounts[id] ?? 0)
                  )
            : null

    return indicators.map((indicator) => ({
        ...indicator,
        explodedNumerator: explode(indicator.numerator),
        explodedDenominator: explode(indicator.denominator),
    }))
}

export const fetchDataSetMetadata = async (engine, dataSetId) => {
    const { dataSet } = await engine.query({
        dataSet: {
            resource: 'dataSets',
            id: dataSetId,
            params: { fields: FIELDS_DATA_SETS },
        },
    })

    const { dataElements, indicators } = await queryLists(engine, {
        dataElements: {
            ids: unique(
                dataSet.dataSetElements.map(({ dataElement }) => dataElement.id)
            ),
            fields: FIELDS_DATA_ELEMENTS,
        },
        indicators: {
            ids: unique([
                ...dataSet.indicators,
                ...dataSet.sections.flatMap((section) => section.indicators),
            ]),
            fields: FIELDS_INDICATORS,
        },
    })

    const { categoryCombos, optionSets } = await queryLists(engine, {
        categoryCombos: {
            ids: unique([
                dataSet.categoryCombo?.id,
                ...dataElements.map((de) => de.categoryCombo?.id),
                ...dataSet.dataSetElements.map((dse) => dse.categoryCombo?.id),
            ]),
            fields: FIELDS_CATEGORY_COMBOS,
        },
        optionSets: {
            ids: unique(
                dataElements.flatMap((de) => [
                    de.optionSet?.id,
                    de.commentOptionSet?.id,
                ])
            ),
            fields: FIELDS_OPTION_SETS,
        },
    })

    const { categories } = await queryLists(engine, {
        categories: {
            ids: unique(categoryCombos.flatMap((cc) => cc.categories)),
            fields: FIELDS_CATEGORIES,
        },
    })

    const { categoryOptions } = await queryLists(engine, {
        categoryOptions: {
            // a category can have many options, so by category
            ids: categories.map(({ id }) => id),
            filterBy: 'categories.id',
            fields: FIELDS_CATEGORY_OPTIONS,
        },
    })

    return {
        dataSets: [dataSet],
        dataElements,
        indicators: await explodeIndicators(engine, indicators),
        categoryCombos,
        categories,
        categoryOptions,
        optionSets,
    }
}
