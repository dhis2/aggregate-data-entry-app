import { useQuery } from '@tanstack/react-query'
import { createSelector } from 'reselect'
import keys from './query-key-factory.js'

const getDataSets = (data) => data.dataSets
const getCustomForms = createSelector(getDataSets, (dataSets) =>
    dataSets
        .filter((dataSet) => dataSet.formType === 'CUSTOM')
        .map((dataSet) => ({
            id: dataSet.id,
            version: dataSet.version,
            dataSet: dataSet.dataSet,
        }))
)

const useCustomForms = ({ enabled = true } = {}) => {
    return useQuery(keys.all, {
        select: getCustomForms,
        enabled,
    })
}

export default useCustomForms
