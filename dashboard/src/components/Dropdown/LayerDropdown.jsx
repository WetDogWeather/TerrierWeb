import { useState } from 'react'
import './dropdown.css'
import { WIND_TRAIL_PARAMS } from '../../Layers/Layer.jsx'

function formatTrailValue(value) {
    const n = Number(value)
    if (!Number.isFinite(n)) return ''
    return (Math.round(n * 1000) / 1000).toString()
}

function WindTrailControls({ layer }) {
    const [values, setValues] = useState(() => {
        const initial = {}
        WIND_TRAIL_PARAMS.forEach((param) => {
            initial[param.name] = layer.trails[param.name]
        })
        return initial
    })

    return (
        <>
            <h3 key={'trails-' + layer.layerName}>Wind trails</h3>
            {WIND_TRAIL_PARAMS.map((param) => (
                <div key={param.name}>
                    <p key={'p-' + param.name} title={param.title}>{param.name} {formatTrailValue(values[param.name])}</p>
                    <input type='range'
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        title={param.title}
                        value={values[param.name]}
                        onChange={(e) => {
                            const value = Number(e.target.value)
                            setValues((prev) => ({ ...prev, [param.name]: value }))
                            layer.trailParamUpdate(param.name, value)
                        }} />
                </div>
            ))}
            <button type='button' className='trail-reset' onClick={() => {
                const next = layer.resetTrailParams()
                if (next) {
                    setValues((prev) => ({ ...prev, ...next }))
                }
            }}>Reset to defaults</button>
        </>
    )
}

// Render the control for a single layer
function LayerDropdown({layer, level, setLevel, extraFields}) {
    const layerName = layer.layerName

    var levelsContent = ""
    if (layer.levels.length > 0) {
        var levelStr = ""
        if (level)
            levelStr = level
        levelsContent = (
            <>
                <h3 key={'levels-'+layerName}>Levels</h3>
                <select name="dropdown-level-select" key="dropdown-level-select" 
                        defaultValue={levelStr} onChange={(e) => setLevel(e.target.value)}>
                    {layer.levels.map( (thisLevel) => {
                        return (<option key={thisLevel} value={thisLevel}>{thisLevel} </option>)
                    })}
                </select>
            </>
        )
    }

    return (
        <>
            <div className='dropdown-content' key={'content-'+layerName}>
            <h2 key={'header-'+layerName}> {layer.getDisplayName()} </h2>
            {levelsContent}
            <h3 key={'colors-'+layerName}>Colors</h3>
            <div className='dropdown-input' key={'dropdown-input-'+layerName}>
                <input type='radio' id='grey' key={'gray-'+layerName} name='color' onClick={() => layer.colorUpdate(false)} 
                    defaultChecked={!layer.colored} />
                <label htmlFor='grey'>Grey</label>
                <input type='radio' id='color' key={'color-'+layerName} name='color' onClick={() => layer.colorUpdate(true)} 
                    defaultChecked={layer.colored} />
                <label htmlFor='color'>Color</label><br />
            </div>
            <h3 key={'sample-type-'+layerName}>Data Sample Type</h3>
            <div className='dropdown-input' key={'dropdown-input-2-'+layerName}>
                <input type='radio' id='variable-nearest' key={'variable-nearest-'+layerName} name='variable' 
                    onClick={() => layer.dataSampleUpdate(0)} 
                    defaultChecked={(layer.dataSampleType == 0)} />
                <label htmlFor='variable-nearest'>Nearest</label>
                <input type='radio' id='variable-linear' key={'variable-linear-'+layerName} name='variable' 
                    onClick={() => layer.dataSampleUpdate(1)} 
                    defaultChecked={(layer.dataSampleType == 1)} />
                <label htmlFor='variable-linear'>Linear</label>
                <input type='radio' id='variable-cubic' key={'variable-cubic-'+layerName} name='variable' 
                    onClick={() => layer.dataSampleUpdate(2)} 
                    defaultChecked={(layer.dataSampleType == 2)} />
                <label htmlFor='variable-cubic'>Cubic</label><br />
            </div>
            <p key={'p-opacity-'+layerName}>Opacity</p>
            <input type='range' min='0' max='255' key={'opacity-'+layerName} 
                defaultValue={layer.opacity} 
                onChange={(e) => layer.opacityUpdate(e.target.value)} />
            <p key={'p-import-'+layerName}>Min Importance</p>
            <input type='range' min='1' max='320' key={'import-'+layerName} 
                defaultValue={layer.minImportance*10}
                onChange={(e) => layer.minImportanceUpdate(e.target.value/10)} />
                {layer.trails ? <WindTrailControls layer={layer} /> : null}
            <br key={'br-'+layerName} />
                { layer.uniqueDropdownElements }
            {extraFields === undefined ? <></> : extraFields}
        </div>
       </>
    )
}

export default LayerDropdown