import { CenteredContent, CircularLoader } from '@dhis2/ui'
import PropTypes from 'prop-types'
import React, { Suspense } from 'react'
import LegacyCustomFormPlugin from '../plugin-legacy-custom-forms/index.jsx'
import { PLUGIN_MODES } from './plugin-modes.js'

// only loaded when another app embeds the workspace, not for custom forms
const DataWorkspacePlugin = React.lazy(() =>
    import('./data-workspace-plugin.jsx').then((module) => ({
        default: module.DataWorkspacePlugin,
    }))
)

// props come from the host app after the plugin starts
const requiredProps = {
    [PLUGIN_MODES.LEGACY_CUSTOM_FORM]: ['htmlCode', 'orgUnitId', 'periodId'],
    [PLUGIN_MODES.DATA_WORKSPACE]: ['orgUnitId', 'periodId', 'dataValues'],
}

const Loader = () => (
    <CenteredContent>
        <CircularLoader />
    </CenteredContent>
)

/*
 * An app has a single plugin entry point: data entry's custom forms by
 * default, the data workspace when another app asks for it.
 */
const PluginEntry = ({
    pluginMode = PLUGIN_MODES.LEGACY_CUSTOM_FORM,
    ...props
}) => {
    const hasProps =
        props.dataSetId &&
        requiredProps[pluginMode].every((name) => props[name] !== undefined)

    if (!hasProps) {
        return <Loader />
    }

    if (pluginMode === PLUGIN_MODES.DATA_WORKSPACE) {
        return (
            <Suspense fallback={<Loader />}>
                <DataWorkspacePlugin {...props} />
            </Suspense>
        )
    }

    return <LegacyCustomFormPlugin {...props} />
}

PluginEntry.propTypes = {
    dataSetId: PropTypes.string.isRequired,
    pluginMode: PropTypes.oneOf(Object.values(PLUGIN_MODES)),
}

export default PluginEntry
