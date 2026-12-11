import React from 'react'

// Remembered across reloads, same as the overlay and basemap picks in App.
const WIND_TRAIL_PREFS = 'dashboard.windTrails'
// Raster starts on the NOAA ramp. Trails start on the texture's own color.
const DEFAULT_RASTER_COLOR_MAP = 'noaa'
const DEFAULT_TRAIL_COLOR_MAP = ''
const DEFAULT_TRAIL_SAMPLE_MODE = 2

// 0 nearest, 1 bilinear, 2 cubic. Anything else falls back.
export function normalizeTrailSampleMode(value, fallback = DEFAULT_TRAIL_SAMPLE_MODE) {
    const n = Number(value)
    return n === 0 || n === 1 || n === 2 ? n : fallback
}

function readWindTrailPrefs() {
    try {
        const raw = localStorage.getItem(WIND_TRAIL_PREFS)
        if (!raw) {
            return null
        }
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' ? parsed : null
    } catch (e) {
        return null
    }
}

function writeWindTrailPrefs(prefs) {
    try {
        localStorage.setItem(WIND_TRAIL_PREFS, JSON.stringify(prefs))
    } catch (e) {
        // Private mode or a full quota can reject writes. The UI still works.
    }
}

// Live wind-trail controls. Numeric defaults come from TrrWindTrails.defaults().
export const WIND_TRAIL_PARAMS = [
    {
        name: 'trailCount', min: 1, max: 8192, step: 1,
        title: 'Number of wind trails'
    },
    {
        name: 'trailLifetime', min: 0.5, max: 60, step: 0.5,
        title: 'Longest a trail stays up, in seconds. New trails vary down to a fifth of this'
    },
    {
        name: 'texRate', min: 0, max: 2, step: 0.01,
        title: 'Texture cycles per second before the speed term'
    },
    {
        name: 'texVelRate', min: 0, max: 40, step: 0.1,
        title: 'How strongly wind speed speeds the texture'
    },
    {
        name: 'texVelExp', min: 0, max: 1, step: 0.01,
        title: 'Log-scale base for the texture speed term. 0 or 1 is linear'
    },
    {
        name: 'trailWidth', min: 0.5, max: 40, step: 0.1,
        title: 'Pixel width of the trail'
    },
    {
        name: 'trailAdvance', min: 2, max: 50, step: 0.1,
        title: 'Pixel distance between trail points'
    },
    {
        name: 'centerCount', min: 2, max: 64, step: 1, fallback: 30,
        title: 'How many centers each trail integrates. 64 is the maximum the shader can hold'
    },
    {
        name: 'minLength', min: 1, max: 200, step: 1, fallback: 0,
        title: 'Minimum path length, in pixels. A trail that stops short of this is hidden entirely'
    },
    {
        name: 'trailVelExp', min: 0, max: 1, step: 0.01,
        title: 'Velocity exponent for trail spacing. 0 keeps a constant advance'
    },
    {
        name: 'minVelocity', min: 0, max: 5, step: 0.01,
        title: 'Wind slower than this, in m/s, keeps the previous direction'
    },
    {
        name: 'maxVelocity', min: 1, max: 80, step: 0.5,
        title: 'Wind speed, in m/s, that maps to the top of the velocity scale'
    },
    {
        name: 'turnAngleLimit', min: -1, max: 1, step: 0.01,
        title: 'Cosine of the widest turn allowed. 1 is straight ahead and -1 allows a reversal. The trail also limits turns from its width and advance, and uses the stricter of the two'
    },
    {
        name: 'turnErrorLimit', min: 0, max: 30, step: 0.1,
        title: 'Accumulated turn error allowed before the trail stops. Higher lets it bend through sharper wind'
    },
    {
        name: 'fadeIn', min: 0, max: 15, step: 0.05,
        title: 'Seconds for a new trail to fade in'
    },
    {
        name: 'fadeOut', min: 0, max: 15, step: 0.05,
        title: 'Seconds for a trail to fade out at the end of its life'
    },
    {
        name: 'trailOpacity', min: 0, max: 1, step: 0.01, fallback: 1,
        title: 'Trail alpha, separate from the wind raster opacity'
    },
    {
        name: 'texPeriod', min: 0, max: 4, step: 0.01,
        title: 'How many times the texture repeats along the trail'
    },
    {
        name: 'texOffsetX', min: -1, max: 1, step: 0.01,
        title: 'Texture shift across the trail'
    },
    {
        name: 'texOffsetY', min: -1, max: 1, step: 0.01,
        title: 'Texture shift along the trail'
    },
]

// Wrapper around a Terrier layer
export default class Layer {

    constructor(terrierOvl, arg1, arg2, arg3, arg4, arg5, 
        arg6, arg7, arg8, arg9, arg10) {
        if (arg1 === undefined) {
            console.log("Invalid call to Layer::constructor() in Terrier.")
            return
        }
        if (arg8 !== undefined) {
            let params = {}
            if (arg1 !== undefined) {
                params['displayName'] = arg1
            }
            if (arg2 !== undefined) {
                params['icon'] = arg2
            }
            if (arg3 !== undefined) {
                params['layerName'] = arg3
            }
            if (arg4 !== undefined) {
                params['levels'] = arg4
            }
            if (arg5 !== undefined) {
                params['units'] = arg5
            }
            if (arg6 !== undefined) {
                params['colorsGrey'] = arg6
            }
            if (arg7 !== undefined) {
                params['colorsNotGrey'] = arg7
            }
            if (arg8 !== undefined) {
                params['timeRange'] = arg8
            }
            if (arg9 !== undefined) {
                params['importanceScale'] = arg9
            }
            if (arg10 !== undefined) {
                params['source'] = arg10
            }
            this._constructorNewStyle(terrierOvl, params)
            return
        }

        this._constructorNewStyle(terrierOvl, arg1)
    }

    // Used to parse out params
    _teaseOutParam(params,name,defValue) {
        if (name in params) {
            return params[name]
        }
        return defValue
    }

    _constructorNewStyle(terrierOvl, params) {
        // Parameters
        this.terrierOvl = terrierOvl

        this.displayName = this._teaseOutParam(params,'displayName','unknown')
        this.icon = this._teaseOutParam(params,'icon',null)
        this.layerName = this._teaseOutParam(params,'layerName',this.displayName)
        this.levels = this._teaseOutParam(params,'levels',[])
        if (this.levels == null) {
            this.levels = []
        }
        this.level = this._teaseOutParam(params,'level',null)
        this.colorsGrey = this._teaseOutParam(params,'colorsGrey',null)
        this.colorsNotGrey = this._teaseOutParam(params,'colors',null)
        this.snowColors = this._teaseOutParam(params,'snowColors',null)
        this.units = this._teaseOutParam(params,'units','C')

        // Default variables
        this.colored = true;
        this.dataSampleType = this._teaseOutParam(params,'interpMode',1);      // 0 = Nearest, 1 = Linear, 2 = Cubic.
        this.opacity = 192;           // 0 - 255.

        this.snapToFrame = this._teaseOutParam(params,'snapToFrame',false);

        this.minImportance = this._teaseOutParam(params,'importanceScale',4)      // 5 - 100.
        this.renderScale = this._teaseOutParam(params,'renderScale',0.5)
        this.timeRange = this._teaseOutParam(params,'timeRange',null)
        this.startFrame = this._teaseOutParam(params,'startFrame','current')
        this.trails = this._teaseOutParam(params,'trails',null)
        this.arrows = this._teaseOutParam(params,'arrows',null)
        this.rasterColorMapId = this.trails ? DEFAULT_RASTER_COLOR_MAP : ''
        this.trailColorMapId = DEFAULT_TRAIL_COLOR_MAP
        if (this.trails) {
            const defaults = this.terrierOvl && this.terrierOvl.terrierModule
                ? this.terrierOvl.terrierModule.windTrailDefaults()
                : null
            const sampleFallback = defaults && defaults.sampleMode != null
                ? defaults.sampleMode
                : DEFAULT_TRAIL_SAMPLE_MODE
            if (defaults) {
                WIND_TRAIL_PARAMS.forEach((param) => {
                    if (this.trails[param.name] == null && defaults[param.name] != null) {
                        this.trails[param.name] = Number(defaults[param.name])
                    } else if (this.trails[param.name] == null && param.fallback != null) {
                        this.trails[param.name] = param.fallback
                    }
                })
            }
            this.trails.sampleMode = this.trails.sampleMode == null
                ? normalizeTrailSampleMode(sampleFallback)
                : normalizeTrailSampleMode(this.trails.sampleMode)
            this._restoreWindTrailPrefs()
        }

        this.source = this._teaseOutParam(params,'source',null)
        this.sources = this._teaseOutParam(params,'sources',null)
        this.temperatureSources = this._teaseOutParam(params,'temperatureSources',null)
        this.loadCallback = this._teaseOutParam(params,'loadCallback',null)
        this.enumValues = this._teaseOutParam(params,'enumValues',[])
        this.frameInfo = this._teaseOutParam(params,'frameInfo',false)
    }

    enable(onOff) {
        if (onOff) {
            if (this.layer == null) {
                const params = {}
                if (this.level !== undefined && this.level !== null) {
                    if (this.level.length > 0) {
                        params['level'] = this.level
                    }
                }
                if (!('level' in params) && this.levels.length != 0 && this.levels[0] != 'none') {
                    params['level'] = this.levels[0]
                }
                params['renderScale'] = this.renderScale
                params['cadence'] = this.timeRange
                params['startFrame'] = this.startFrame
                if (this.loadCallback) {
                    params['loadCallback'] = this.loadCallback
                }
                if (this.trails) {
                    params['trails'] = this.trails
                }
                if (this.arrows) {
                    params['arrows'] = this.arrows
                }
                params['frameInfo'] = this.frameInfo
                const activeMap = this.getColorMap()
                if (activeMap) {
                    params['colorMap'] = activeMap
                }
                if (this.source) {
                    // Start with a hard defined visual layer
                    params['source'] = this.source
                    this.layer = this.terrierOvl.startLayer('visual', params)
                } else {
                    if (!this.sources) {
                        this.sources = this.terrierOvl.terrierModule.sourcesFromLayerName(this.layerName)
                    }
                    if (this.temperatureSources) {
                        params['temperatureSources'] = this.temperatureSources                   
                    }
                    params['sources'] = this.sources
                    this.layer = this.terrierOvl.startLayer(this.layerName, params)
                    this.terrierOvl.setNearestFrame(this.snapToFrame)
                }
            }
        } else {
            if (this.layer != null) {
                this.terrierOvl.stopLayer(this.layer)
                this.layer = null
            }
        }
        if (onOff) {
            this.colorUpdate(this.colored);
            this.dataSampleUpdate(this.dataSampleType);
            this.opacityUpdate(this.opacity);
            this.minImportanceUpdate(this.minImportance);
            if (this.trails) {
                this.trailColorMapUpdate(this.trailColorMapId || '')
            }
        }
    }

    colorMapChoices() {
        const module = this.terrierOvl && this.terrierOvl.terrierModule
        if (module && module.windColorMaps) {
            return module.windColorMaps()
        }
        return []
    }

    colorMapById(id) {
        if (!id) {
            return null
        }
        const choice = this.colorMapChoices().find((entry) => entry.id === id)
        return choice ? choice.map : null
    }

    colorUpdate(isNowColored) {
        this.colored = isNowColored
        let newShaderColorMap = isNowColored ? this.colorsNotGrey : this.colorsGrey
        if (this.trails && this.rasterColorMapId) {
            const chosen = this.colorMapById(this.rasterColorMapId)
            if (chosen) {
                newShaderColorMap = chosen
            }
        }

        if (this.layer != null && newShaderColorMap) {
            this.layer.setColorMap(newShaderColorMap)
            if (this.snowColors) {
                this.layer.setSnowColorMap(this.snowColors)
            }
        }

        if (typeof this.onVisualChange === 'function') {
            this.onVisualChange()
        }
    }

    // Speed color map for the velocity raster. Empty leaves the current map alone.
    rasterColorMapUpdate(id) {
        this.rasterColorMapId = id || ''
        this.colored = id !== 'grey'
        const chosen = this.colorMapById(this.rasterColorMapId)
        if (this.layer != null && chosen) {
            this.layer.setColorMap(chosen)
        }
        if (typeof this.onVisualChange === 'function') {
            this.onVisualChange()
        }
        this._saveWindTrailPrefs()
    }

    // Empty id clears the trail map so the texture's color and alpha are used.
    trailColorMapUpdate(id) {
        this.trailColorMapId = id || ''
        if (this.layer != null) {
            this.layer.setTrailColorMap(this.colorMapById(this.trailColorMapId))
        }
        this._saveWindTrailPrefs()
    }

    // How a trail reads the wind target. 0 nearest, 1 bilinear, 2 cubic.
    trailSampleUpdate(mode) {
        const sampleMode = normalizeTrailSampleMode(mode)
        if (this.trails) {
            this.trails.sampleMode = sampleMode
        }
        if (this.layer != null) {
            this.layer.setTrailParam('sampleMode', sampleMode)
        }
        this._saveWindTrailPrefs()
    }

    dataSampleUpdate(n) {
        this.dataSampleType = n;

        this.layer.setInterpMode(['nearest','linear','cubic'][n])
    }

    opacityUpdate(n) {
        this.opacity = n;

        // TODO: Make this from 0 to 1
        if (this.layer != null) {
            this.layer.setOpacity(n / 255)
        }
    }

    minImportanceUpdate(n) {
        this.minImportance = n;

        if (this.layer != null) {
            this.layer.setImportanceScale(Math.min(32, Math.max(1, n)))
        }
    }

    trailParamUpdate(name, value) {
        const numeric = Number(value)
        if (this.trails) {
            this.trails[name] = numeric
        }
        if (this.layer != null) {
            this.layer.setTrailParam(name, numeric)
        }
        this._saveWindTrailPrefs()
    }

    // Overlay a previous session on the native defaults. Unknown color map
    // ids are left alone so a missing ramp does not blank the control.
    _restoreWindTrailPrefs() {
        const saved = readWindTrailPrefs()
        if (!saved) {
            return
        }
        const params = saved.params
        if (params && typeof params === 'object') {
            WIND_TRAIL_PARAMS.forEach((param) => {
                const value = Number(params[param.name])
                if (!Number.isFinite(value)) {
                    return
                }
                this.trails[param.name] = Math.min(param.max, Math.max(param.min, value))
            })
        }
        if (typeof saved.rasterColorMapId === 'string' && this.colorMapById(saved.rasterColorMapId)) {
            this.rasterColorMapId = saved.rasterColorMapId
            this.colored = saved.rasterColorMapId !== 'grey'
        }
        if (saved.trailColorMapId === '' ||
            (typeof saved.trailColorMapId === 'string' && this.colorMapById(saved.trailColorMapId))) {
            this.trailColorMapId = saved.trailColorMapId || ''
        }
        if (params && Object.prototype.hasOwnProperty.call(params, 'sampleMode')) {
            this.trails.sampleMode = normalizeTrailSampleMode(params.sampleMode, this.trails.sampleMode)
        }
    }

    _saveWindTrailPrefs() {
        if (!this.trails) {
            return
        }
        const params = {}
        WIND_TRAIL_PARAMS.forEach((param) => {
            const value = Number(this.trails[param.name])
            if (Number.isFinite(value)) {
                params[param.name] = value
            }
        })
        params.sampleMode = normalizeTrailSampleMode(this.trails.sampleMode)
        writeWindTrailPrefs({
            params,
            rasterColorMapId: this.rasterColorMapId || '',
            trailColorMapId: this.trailColorMapId || '',
        })
    }

    // Put every saved trail value back to its default, including both color maps.
    resetTrailParams() {
        const defaults = this.terrierOvl && this.terrierOvl.terrierModule
            ? this.terrierOvl.terrierModule.windTrailDefaults()
            : null
        const next = {}
        WIND_TRAIL_PARAMS.forEach((param) => {
            const fromNative = defaults && defaults[param.name] != null
                ? Number(defaults[param.name])
                : null
            const value = Number.isFinite(fromNative) ? fromNative
                : (param.fallback != null ? Number(param.fallback) : null)
            if (!Number.isFinite(value)) {
                return
            }
            next[param.name] = value
            this.trailParamUpdate(param.name, value)
        })
        const sampleFallback = defaults && defaults.sampleMode != null
            ? defaults.sampleMode
            : DEFAULT_TRAIL_SAMPLE_MODE
        this.trailSampleUpdate(sampleFallback)
        this.rasterColorMapUpdate(DEFAULT_RASTER_COLOR_MAP)
        this.trailColorMapUpdate(DEFAULT_TRAIL_COLOR_MAP)
        return next
    }

    // Change the level being displayed
    setLevel(newLevel) {
        if (this.layer != null) {
            this.layer.setLevel(newLevel)
        }
        this.level = newLevel
    }

    getDisplayName() {
        return this.displayName;
    }

    getIcon() {
        return this.icon;
    }

    getColorMap() {
        if (this.trails && this.rasterColorMapId) {
            const chosen = this.colorMapById(this.rasterColorMapId)
            if (chosen) {
                return chosen
            }
        }
        if (this.colored) {
            return this.colorsNotGrey;
        } else {
            return this.colorsGrey;
        }
    }

    getUnits() {
        return this.units;
    }

    // Return available time range
    getTimeRange() {
        return this.timeRange
    }

    // Change the time range of a running layer
    setTimeRange(timeRange) {
        this.terrierOvl.setCadence(timeRange)
    }
    
    // Query the given location on the screen for a data value
    queryValue(x,y) {
        if (this.layer == null) {
            return null
        }

        return this.layer.queryValue(x,y)
    }
}