import Terrier from "./terrier/terrier.js"

function startMap() {
    const urlParams = new URLSearchParams(window.location.search)

    // Access to Terrier stack
    let stackName = urlParams.get('stack') ?? 'nokey'
    let auth = urlParams.get('auth') ?? 'nokey'

    // Map location and style
    let mapStyle = urlParams.get('mapstyle') ?? 'streets'
    let lon = parseFloat(urlParams.get('lon') ?? '12.550343')
    let lat = parseFloat(urlParams.get('lat') ?? '55.665957')
    let zoom = parseFloat(urlParams.get('zoom') ?? '2')

    // Source information
    let source = urlParams.get('source') ?? null
    let region = urlParams.get('region') ?? null
    let product = urlParams.get('product') ?? null
    let variable = urlParams.get('variable') ?? null
    let level = urlParams.get('level') ?? null

    // Cadence
    let cadenceStart = parseFloat(urlParams.get('mintime') ?? '0')
    let cadenceEnd = parseFloat(urlParams.get('maxtime') ?? '24')
    let cadenceCount = parseInt(urlParams.get('timecount') ?? '24')

    // Display
    let opacity = parseFloat(urlParams.get('opacity') ?? '0.5')
    let importFactor = parseFloat(urlParams.get('factor') ?? '16.0')
    let timePlay = parseFloat(urlParams.get('timeplay') ?? '0.0')
    let interp = urlParams.get('interp') ?? 'linear'
    let snapTime = parseInt(urlParams.get('snaptime') ?? '0')

    console.log(urlParams)

    const mapUrl = `https://api.maptiler.com/maps/${mapStyle}/style.json?key=shArXuSxvZazDjMsjkIm`
    const map = new maplibregl.Map({
        container: 'map',
        style: mapUrl,
        center: [lon, lat],
        zoom: zoom
    });

    // Tell Terrier to hook itself into MapLibre
    Terrier.startMapLibre(stackName, auth, map, (ovl) => {
        // Wait for Terrier to set up before accessing colormaps
        let colorMapName = (urlParams.get('colormap') ?? "REFLECTIVITY_HRRR_COMPATIBLE").toUpperCase()
        let colorMap = Terrier[colorMapName]

        let sources = Terrier.sourcesForVariable({source:source,
                                                    region:region,
                                                    product:product,
                                                    variable:variable,
                                                    level:level})
        
        let layer = ovl.startLayer('layer', {
            sources: sources,
            colorMap: colorMap,
            cadence: [cadenceStart*3600,cadenceEnd*3600,cadenceCount],
            interpMode: interp,
            opacity: opacity,
            importFactor: importFactor,
          'loadCallback': (manifest) => {
          }
        })

        if (snapTime) {
            ovl.setNearestFrame(true)
        }

        // Animate the results
        if (timePlay > 0.0) {
            ovl.timePlay({period: 6.0})
        }
    })

    return map
}

let map = startMap()
