var map = L.map('map').setView([30.0, 0.0], 2);

//Adds map tiles and attribution (sattelite from maptiler)
L.tileLayer('https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=3VvJutzcnzqzLuFD42EP', {
    attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>',
    maxZoom: 18
}).addTo(map);

var aircraftMarkers = {};
var flightPaths = {};
var loadingIndicator = document.getElementById('loading');

function createAircraftIcon(heading) {
    return L.divIcon({
        className: 'aircraft-marker',
        html: `<div style="transform: rotate(${heading || 0}deg); font-size: 16px;">✈️</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });
}
async function loadAirports() {
    try{
        const response = await fetch('airportDataGeoJson.geojson');
        if (!response.ok) throw new Error("GeoJSON not found");
        let airportData = await response.json();
        
        //filter data to only include certain airports for processing
        // airportData = airportData.features
        //     .filter(airport => 
        //         airport.properties.iso_country === 'US' &&
        //         airport.properties.type === 'large_airport'
        //     ).slice(0, 10);

        
        //print on leaflet map
        L.geoJSON(airportData, {
            onEachFeature: function (feature, layer) {
                //if the 
                if (feature.properties) {
                    layer.bindPopup(`<b>${feature.properties.name}</b><br>Type: ${feature.properties.type}`);
                }
            }
        }).addTo(map);
    }
    catch (err) {
        console.error("Error loading airports:", err);
    }
}



// const csv = require('csvtojson');

// //lReads the csv file and converts to json
// async function loadAirports() {
//     let airportData = await csv().fromFile('airportData.csv');

//     //filter data to only include airports for processing
//     airportData = airportData.filter(airport => 
//          airport.iso_country === 'US'
//     );
//     airportData = airportData.slice(0, 10);
//     //for each airport in the airport data
//     airportData.forEach((airport) => {
//         //check for thease values during the loop
//         const latitude = parseFloat(airport.latitude_deg);
//         const longitude = parseFloat(airport.longitude_deg);
//         //if long and nat are not numbers, skip this airport
//         if (isNaN(latitude) || isNaN(longitude)) return;
//         const airportName = airport.name;

//         //create a marker for each airport
//         const airportMarker = L.marker([latitude, longitude]).addTo(map);
//         airportMarker.bindPopup(`<b>${airportName}</b>`);
//     });
// }


function msToKnots(ms) {
    return Math.round(ms * 1.94384);
}

function metersToFeet(meters) {
    return Math.round(meters * 3.28084);
}

function getNetJetsRegion(callsign) {
    if (callsign.startsWith('EJA')) return 'NetJets US';
    if (callsign.startsWith('NJE')) return 'NetJets Europe';
    if (callsign.startsWith('NJU')) return 'NetJets UK';
    if (callsign.startsWith('NEJ')) return 'NetJets China';
    return 'NetJets (Unknown Region)';
}


// Using proxy server to avoid CORS issues and handle OAuth2 authentication
const PROXY_URL = 'http://localhost:3001/api/flights';

async function fetchFlightData() {
    try {
        loadingIndicator.style.display = 'block';
        
        // Fetch through our proxy server instead of directly from OpenSky
        const response = await fetch(PROXY_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        updateAircraft(data.states || []);
        loadingIndicator.style.display = 'none';
        
    } catch (error) {
        console.error('Error:', error);
        loadingIndicator.innerHTML = 'Error loading flights. Retrying...';
        setTimeout(() => {
            loadingIndicator.style.display = 'none';
        }, 3000);
    }
}

function updateAircraft(states) {
    const currentAircraft = new Set();
    
    states.forEach(state => {
        const [icao24, callsign, origin_country, time_position, last_contact,
               longitude, latitude, baro_altitude, on_ground, velocity,
               true_track, vertical_rate] = state;

        //filter: only netjets flights with position (global coverage)
        //EJA = NetJets US, NJE = NetJets Europe, NJU = NetJets UK, NEJ = NetJets China
        if (!callsign) return;
        const trimmedCallsign = callsign.trim();
        const netJetsPrefixes = ['EJA', 'NJE', 'NJU', 'NEJ'];
        if (!netJetsPrefixes.some(prefix => trimmedCallsign.startsWith(prefix))) return;
        if (!latitude || !longitude) return;
        
        currentAircraft.add(icao24);
        const position = [latitude, longitude];
        const heading = true_track || 0;
        
        const popupContent = `
            <div class="flight-info">
                <div class="flight-callsign">${callsign ? callsign.trim() : 'Unknown'}</div>
                <div class="flight-details">
                    <strong>ICAO24:</strong> ${icao24}<br>
                    <strong>Country:</strong> ${origin_country || 'Unknown'}<br>
                    <strong>Region:</strong> ${getNetJetsRegion(trimmedCallsign)}<br>
                    <strong>Status:</strong> ${on_ground ? 'On Ground' : 'Airborne'}<br>
                    <strong>Altitude:</strong> ${baro_altitude ? metersToFeet(baro_altitude) + ' ft' : 'Unknown'}<br>
                    <strong>Speed:</strong> ${velocity ? msToKnots(velocity) + ' kts' : 'Unknown'}<br>
                    <strong>Heading:</strong> ${Math.round(heading)}°
                </div>
            </div>
        `;
        
        if (aircraftMarkers[icao24]) {
            const marker = aircraftMarkers[icao24];
            marker.setLatLng(position);
            marker.setIcon(createAircraftIcon(heading));
            marker.setPopupContent(popupContent);
            
            if (flightPaths[icao24]) {
                const path = flightPaths[icao24];
                const latLngs = path.getLatLngs();
                
                if (latLngs.length > 30) {
                    latLngs.shift();
                }
                
                latLngs.push(position);
                path.setLatLngs(latLngs);
            }
        } else {
            const marker = L.marker(position, {
                icon: createAircraftIcon(heading)
            }).addTo(map);
            
            marker.bindPopup(popupContent);
            aircraftMarkers[icao24] = marker;
            
            const path = L.polyline([position], {
                color: '#3498db',
                weight: 2,
                opacity: 0.6
            }).addTo(map);
            
            flightPaths[icao24] = path;
        }
    });
    
    Object.keys(aircraftMarkers).forEach(icao24 => {
        if (!currentAircraft.has(icao24)) {
            map.removeLayer(aircraftMarkers[icao24]);
            map.removeLayer(flightPaths[icao24]);
            delete aircraftMarkers[icao24];
            delete flightPaths[icao24];
        }
    });
}

fetchFlightData();
// Update interval to 90 seconds to stay within 4,000 daily credit limit
// 4,000 credits ÷ 4 credits per global request = 1,000 requests/day
// 86,400 seconds ÷ 1,000 requests = 86.4 seconds (using 90s for safety)
setInterval(fetchFlightData, 90000);

loadAirports()
