var map = L.map('map').setView([39.8283, -98.5795], 5);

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

function msToKnots(ms) {
    return Math.round(ms * 1.94384);
}

function metersToFeet(meters) {
    return Math.round(meters * 3.28084);
}

async function fetchFlightData() {
    try {
        // Show loading symbol when accessing API
        loadingIndicator.style.display = 'block';
        // Fetch data from OpenSky Network API
        const response = await fetch('https://opensky-network.org/api/states/all');
        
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

        //filter: only on air netjets flights with position
        //adding implementation to show only netjets flights
        if (!callsign || !callsign.trim().startsWith('EJA')) return;
        if (!latitude || !longitude || on_ground) return;
        
        currentAircraft.add(icao24);
        const position = [latitude, longitude];
        const heading = true_track || 0;
        
        const popupContent = `
            <div class="flight-info">
                <div class="flight-callsign">${callsign ? callsign.trim() : 'Unknown'}</div>
                <div class="flight-details">
                    <strong>ICAO24:</strong> ${icao24}<br>
                    <strong>Country:</strong> ${origin_country || 'Unknown'}<br>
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
        // Fetch and display airport data for each valid icao24. icao24 is NOT valid
        fetchAirportData(icao24);
        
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
//Helper function to fetch airport data
async function fetchAirportData(icao) {
    try{
        //icao to string
        icao = String(icao).trim();
        //concatenate api url with icao
        url ='https://airport-data.com/api/ap_info.json?icao=' + icao;
        //fetch data from api
        const response = await fetch(url);
        //get the data in json format
        const airportData = await response.json();
        //call the helper function to show airport on map
        printAirport(airportData);
        return airportData;
    } 
    catch (error) {
        console.error('Error fetching airport data:', error);
        return null;
    }
}
//helper print circles on map from airport data. 
//input is airport data from fetchAirportData function in json format
function printAirport(airportData) {
    //check for invalid data
    if (!airportData) return;
    //loop through all the airports in the data
     const { latitude, longitude, airportName} = airportData;
        if (!latitude || !longitude) return;
        //create a marker for the airport with given latitude and longitude
        var airportMarker = L.marker([latitude, longitude]).addTo(map);
        //station popup to be implemented later 
    
} 




fetchFlightData();
setInterval(fetchFlightData, 15000);
