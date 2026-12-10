import React from 'react'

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
            var params = {}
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
        if (this.trails) {
            const defaults = this.terrierOvl && this.terrierOvl.terrierModule
                ? this.terrierOvl.terrierModule.windTrailDefaults()
                : null
            if (defaults) {
                WIND_TRAIL_PARAMS.forEach((param) => {
                    if (this.trails[param.name] == null && defaults[param.name] != null) {
                        this.trails[param.name] = Number(defaults[param.name])
                    }
                })
            }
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
                    params['level'] = this.level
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
                params['frameInfo'] = this.frameInfo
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
        }
    }

    colorUpdate(isNowColored) {
        var newShaderColorMap;

        if (isNowColored) {
            newShaderColorMap = this.colorsNotGrey;
        } else {
            newShaderColorMap = this.colorsGrey;
        }

        if (this.layer != null) {
            this.layer.setColorMap(newShaderColorMap)
            if (this.snowColors) {
                this.layer.setSnowColorMap(this.snowColors)
            }
        }

        this.colored = isNowColored;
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
    }

    // Put every live trail slider back to TrrWindTrails.defaults().
    resetTrailParams() {
        const defaults = this.terrierOvl && this.terrierOvl.terrierModule
            ? this.terrierOvl.terrierModule.windTrailDefaults()
            : null
        if (!defaults) {
            return null
        }
        const next = {}
        WIND_TRAIL_PARAMS.forEach((param) => {
            if (defaults[param.name] != null) {
                const value = Number(defaults[param.name])
                next[param.name] = value
                this.trailParamUpdate(param.name, value)
            }
        })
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