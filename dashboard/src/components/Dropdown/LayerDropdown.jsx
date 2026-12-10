import { useState } from 'react'
import './dropdown.css'
import { WIND_TRAIL_PARAMS, normalizeTrailSampleMode } from '../../Layers/Layer.jsx'

const TRAIL_SAMPLE_CHOICES = [
    { mode: 0, label: 'Nearest' },
    { mode: 1, label: 'Linear' },
    { mode: 2, label: 'Cubic' },
]

function formatTrailValue(value) {
    const n = Number(value)
    if (!Number.isFinite(n)) return ''
    return (Math.round(n * 1000) / 1000).toString()
}

function ColorMapSelect({ label, value, choices, allowTexture, onPick }) {
    return (
        <select className='trail-color-map'
            aria-label={label}
            title={label}
            value={value}
            onChange={(e) => onPick(e.target.value)}>
            {allowTexture ? <option value=''>Texture</option> : null}
            {choices.map((choice) => (
                <option key={choice.id} value={choice.id}>{choice.name}</option>
            ))}
        </select>
    )
}

function WindTrailControls({ layer, onRasterReset }) {
    const [values, setValues] = useState(() => {
        const initial = {}
        WIND_TRAIL_PARAMS.forEach((param) => {
            initial[param.name] = layer.trails[param.name]
        })
        return initial
    })
    const [colorMapId, setColorMapId] = useState(layer.trailColorMapId || '')
    const [sampleMode, setSampleMode] = useState(() => normalizeTrailSampleMode(layer.trails.sampleMode))
    const choices = layer.colorMapChoices()

    return (
        <>
            <h3 key={'trails-' + layer.layerName}>Wind trails</h3>
            <p title='How each trail step reads the wind target. Nearest takes one texel, linear blends the surrounding four, and cubic uses a 4×4 Mitchell kernel.'>Trail sampling</p>
            <div className='dropdown-input'>
                {TRAIL_SAMPLE_CHOICES.map((choice) => (
                    <span key={choice.mode}>
                        <input type='radio'
                            id={`trail-sample-${choice.mode}-${layer.layerName}`}
                            name={`trail-sample-${layer.layerName}`}
                            checked={sampleMode === choice.mode}
                            onChange={() => {
                                setSampleMode(choice.mode)
                                layer.trailSampleUpdate(choice.mode)
                            }} />
                        <label htmlFor={`trail-sample-${choice.mode}-${layer.layerName}`}>{choice.label}</label>
                    </span>
                ))}
            </div>
            <p title='When set, trails use this speed color map and only the texture alpha. Texture keeps the image color and alpha.'>Trail color</p>
            <ColorMapSelect label='Trail color map'
                value={colorMapId}
                choices={choices}
                allowTexture={true}
                onPick={(id) => {
                    setColorMapId(id)
                    layer.trailColorMapUpdate(id)
                }} />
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
                setSampleMode(normalizeTrailSampleMode(layer.trails.sampleMode))
                setColorMapId(layer.trailColorMapId || '')
                onRasterReset(layer.rasterColorMapId || 'noaa')
            }}>Reset to defaults</button>
        </>
    )
}

// Render the control for a single layer
function RasterColorSelect({ value, choices, onPick }) {
    return (
        <ColorMapSelect label='Velocity color map'
            value={value}
            choices={choices}
            allowTexture={false}
            onPick={onPick} />
    )
}

function LayerDropdown({layer, level, setLevel, extraFields}) {
    const layerName = layer.layerName
    const [rasterColorMapId, setRasterColorMapId] = useState(layer.rasterColorMapId || 'noaa')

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
            <h3 key={'colors-'+layerName}>{layer.trails ? 'Velocity colors' : 'Colors'}</h3>
            {layer.trails ? <RasterColorSelect
                value={rasterColorMapId}
                choices={layer.colorMapChoices()}
                onPick={(id) => {
                    setRasterColorMapId(id)
                    layer.rasterColorMapUpdate(id)
                }} /> :
            <div className='dropdown-input' key={'dropdown-input-'+layerName}>
                <input type='radio' id={'grey-'+layerName} key={'gray-'+layerName} name={'color-'+layerName} onClick={() => layer.colorUpdate(false)} 
                    defaultChecked={!layer.colored} />
                <label htmlFor={'grey-'+layerName}>Grey</label>
                <input type='radio' id={'color-'+layerName} key={'color-'+layerName} name={'color-'+layerName} onClick={() => layer.colorUpdate(true)} 
                    defaultChecked={layer.colored} />
                <label htmlFor={'color-'+layerName}>Color</label><br />
            </div>}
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
                {layer.trails ? <WindTrailControls layer={layer} onRasterReset={setRasterColorMapId} /> : null}
            <br key={'br-'+layerName} />
                { layer.uniqueDropdownElements }
            {extraFields === undefined ? <></> : extraFields}
        </div>
       </>
    )
}

export default LayerDropdown