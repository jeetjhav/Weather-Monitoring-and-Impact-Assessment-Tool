const AWS = require('aws-sdk');
const axios = require('axios');

class FlightWeatherTracker {
    constructor(config = {}) {
        this.dynamoTablePrefix = config.dynamoTablePrefix || 'FlightWeather';
        this.awsRegion = config.awsRegion || 'us-east-2';
        this.proxyUrl = config.proxyUrl || 'http://localhost:3001/api/flights';
        this.weatherApiBaseUrl = 'https://api.weather.gov';
        
        // Track only specific aircraft (set to null to track all)
        this.targetIcao24 = config.targetIcao24 || null;
        this.targetCallsign = config.targetCallsign || null;
        
        AWS.config.update({ region: this.awsRegion });
        this.dynamoDB = new AWS.DynamoDB();
        this.docClient = new AWS.DynamoDB.DocumentClient();
        
        this.lastPositions = new Map();
        
        this.lastWeatherFetch = new Map();
        this.weatherCacheDuration = 300000; // 5 minutes in milliseconds
    }

    // Creates the dynamoDb table
    async createAircraftTable(icao24) {
        const tableName = `${this.dynamoTablePrefix}_${icao24}`;
        
        try {
            await this.dynamoDB.describeTable({ TableName: tableName }).promise();
            console.log(`Table ${tableName} already exists`);
            return true;
        } catch (error) {
            if (error.code === 'ResourceNotFoundException') {
                //Create Table.
                try {
                    const params = {
                        TableName: tableName,
                        KeySchema: [
                            { AttributeName: 'timestamp', KeyType: 'HASH' }
                        ],
                        AttributeDefinitions: [
                            { AttributeName: 'timestamp', AttributeType: 'S' }
                        ],
                        BillingMode: 'PAY_PER_REQUEST'
                    };
                    
                    await this.dynamoDB.createTable(params).promise();
                    
                    await this.dynamoDB.waitFor('tableExists', { TableName: tableName }).promise();
                    console.log(`Created table ${tableName}`);
                    return true;
                } catch (createError) {
                    console.error(`Error creating table ${tableName}:`, createError);
                    return false;
                }
            } else {
                console.error(`Error checking table ${tableName}:`, error);
                return false;
            }
        }
    }

    //Check meaningfull position change
    hasPositionChanged(icao24, latitude, longitude) {
        const lastPos = this.lastPositions.get(icao24);
        
        if (!lastPos) {
            return true;
        }
        
        const latDiff = Math.abs(latitude - lastPos.lat);
        const lonDiff = Math.abs(longitude - lastPos.lon);
        
        // Position changed if moved more than 0.01 degrees (~1km)
        return latDiff > 0.01 || lonDiff > 0.01;
    }

    //Check if we should fetch new weather data (not cached)
    shouldFetchWeather(icao24) {
        const lastFetch = this.lastWeatherFetch.get(icao24);
        
        if (!lastFetch) {
            return true;
        }
        
        const timeSinceLastFetch = Date.now() - lastFetch;
        return timeSinceLastFetch > this.weatherCacheDuration;
    }

    //Weather API call
    async getWeatherData(latitude, longitude) {
        try {
            const pointsUrl = `${this.weatherApiBaseUrl}/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`;
            const pointsResponse = await axios.get(pointsUrl, {
                headers: { 'User-Agent': 'FlightWeatherTracker/1.0' },
                timeout: 10000
            });
            
            if (pointsResponse.status !== 200) {
                return null;
            }
            
            const pointsData = pointsResponse.data;
            const { gridId, gridX, gridY } = pointsData.properties;
            
            const gridpointUrl = `${this.weatherApiBaseUrl}/gridpoints/${gridId}/${gridX},${gridY}`;
            const gridpointResponse = await axios.get(gridpointUrl, {
                headers: { 'User-Agent': 'FlightWeatherTracker/1.0' },
                timeout: 10000
            });
            
            if (gridpointResponse.status !== 200) {
                return null;
            }
            
            const props = gridpointResponse.data.properties;
            
            const weatherData = {
                temperature_c: this.getCurrentValue(props.temperature),
                wind_speed_ms: this.getCurrentValue(props.windSpeed),
                wind_gust_ms: this.getCurrentValue(props.windGust) || 0,
                precipitation_type: this.determinePrecipType(props)
            };
            
            return weatherData;
            
        } catch (error) {
            console.error(`Error fetching weather data for ${latitude}, ${longitude}:`, error.message);
            return null;
        }
    }

    getCurrentValue(dataSeries) {
        if (!dataSeries || !dataSeries.values || dataSeries.values.length === 0) {
            return 0;
        }
        
        try {
            return dataSeries.values[0].value || 0;
        } catch (error) {
            return 0;
        }
    }

    determinePrecipType(props) {
        const hazards = props.hazards?.values || [];
        
        for (const hazard of hazards) {
            const values = hazard.value || [];
            for (const value of values) {
                const phenomenon = (value.phenomenon || '').toLowerCase();
                
                if (phenomenon.includes('rain') || phenomenon.includes('shower')) {
                    return 'rain';
                } else if (phenomenon.includes('snow') || phenomenon.includes('blizzard')) {
                    return 'snow';
                } else if (phenomenon.includes('thunderstorm')) {
                    return 'thunderstorm';
                } else if (phenomenon.includes('ice') || phenomenon.includes('sleet')) {
                    return 'ice';
                } else if (phenomenon.includes('fog')) {
                    return 'fog';
                }
            }
        }
        
        // Check probability of precipitation
        const precipProb = this.getCurrentValue(props.probabilityOfPrecipitation);
        if (precipProb > 50) {
            return 'precipitation';
        }
        
        return 'none';
    }

    // Store flight weather data to DynamoDB
    async storeFlightWeather(icao24, timestamp, latitude, longitude, altitude, weatherData) {
        const tableName = `${this.dynamoTablePrefix}_${icao24}`;
        
        try {
            const item = {
                timestamp: timestamp,
                latitude: latitude,
                longitude: longitude,
                altitude: altitude || 0,
                weather_precipitation_type: weatherData.precipitation_type,
                temperature_c: weatherData.temperature_c,
                wind_speed_ms: weatherData.wind_speed_ms,
                wind_gust_ms: weatherData.wind_gust_ms,
                risk: 4  // Default risk value holder
            };
            
            await this.docClient.put({
                TableName: tableName,
                Item: item
            }).promise();
            
            return true;
        } catch (error) {
            console.error(`Error storing data to DynamoDB table ${tableName}:`, error);
            return false;
        }
    }

    async processFlightUpdate(state) {
        const [icao24, callsign, origin_country, time_position, last_contact,
               longitude, latitude, baro_altitude, on_ground, velocity,
               true_track, vertical_rate] = state;
        
        if (!callsign) return false;
        
        const trimmedCallsign = callsign.trim();
        const netJetsPrefixes = ['EJA', 'NJE', 'NJU', 'NEJ'];
        
        if (!netJetsPrefixes.some(prefix => trimmedCallsign.startsWith(prefix))) {
            return false;
        }
        
        // Filter for specific aircraft if configured
        if (this.targetIcao24 && icao24 !== this.targetIcao24) {
            return false;
        }
        
        if (this.targetCallsign && trimmedCallsign !== this.targetCallsign) {
            return false;
        }
        
        if (!latitude || !longitude) return false;
        
        if (!this.hasPositionChanged(icao24, latitude, longitude)) {
            return false;
        }
        
        this.lastPositions.set(icao24, { lat: latitude, lon: longitude });
        
        if (!this.shouldFetchWeather(icao24)) {
            console.log(`Skipping weather fetch for ${trimmedCallsign} (cached)`);
            return false;
        }
        
        console.log(`\nProcessing update for ${trimmedCallsign} (${icao24})`);
        console.log(`Position: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}, Altitude: ${baro_altitude || 0}m`);
        
        const tableCreated = await this.createAircraftTable(icao24);
        if (!tableCreated) {
            return false;
        }
        
        let weatherData = await this.getWeatherData(latitude, longitude);
        
        if (!weatherData) {
            console.log(`No weather data available, using defaults`);
            weatherData = {
                temperature_c: 0,
                wind_speed_ms: 0,
                wind_gust_ms: 0,
                precipitation_type: 'unknown'
            };
        } else {
            this.lastWeatherFetch.set(icao24, Date.now());
        }
        
        const timestamp = new Date(last_contact * 1000).toISOString();
        
        const success = await this.storeFlightWeather(
            icao24,
            timestamp,
            latitude,
            longitude,
            baro_altitude,
            weatherData
        );
        
        if (success) {
            console.log(`Stored weather data for ${trimmedCallsign}`);
            console.log(`Weather: Temp ${weatherData.temperature_c} C, Wind ${weatherData.wind_speed_ms} m/s, Precip: ${weatherData.precipitation_type}`);
        }
        
        return success;
    }

    //Fetch flight data from the proxy server (ideally similar to flight-tracker.js use)
    async fetchFlightData() {
        try {
            const response = await axios.get(this.proxyUrl, { timeout: 15000 });
            
            if (response.status !== 200) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return response.data.states || [];
        } catch (error) {
            console.error('Error fetching flight data:', error.message);
            return [];
        }
    }

    async runMonitoringLoop(updateInterval = 90000) {
        console.log('Starting Flight Weather Tracker');
        console.log('='.repeat(60));
        console.log(`Update interval: ${updateInterval / 1000} seconds`);
        
        if (this.targetIcao24) {
            console.log(`TRACKING SINGLE AIRCRAFT BY ICAO24: ${this.targetIcao24}`);
        } else if (this.targetCallsign) {
            console.log(`TRACKING SINGLE AIRCRAFT BY CALLSIGN: ${this.targetCallsign}`);
        } else {
            console.log(`Monitoring ALL NetJets flights (EJA, NJE, NJU, NEJ)`);
        }
        
        console.log(`Using proxy: ${this.proxyUrl}`);
        console.log('='.repeat(60));
        
        const monitor = async () => {
            try {
                const now = new Date().toLocaleString();
                console.log(`\n[${now}] Fetching flight data...`);
                
                const states = await this.fetchFlightData();
                
                const netJetsFlights = states.filter(state => {
                    const callsign = state[1];
                    const latitude = state[6];
                    const longitude = state[5];
                    const icao24 = state[0];
                    
                    if (!callsign || !latitude || !longitude) return false;
                    
                    const trimmed = callsign.trim();
                    
                    // Check NetJets prefix
                    const isNetJets = ['EJA', 'NJE', 'NJU', 'NEJ'].some(prefix => trimmed.startsWith(prefix));
                    if (!isNetJets) return false;
                    
                    // Apply filters if set
                    if (this.targetIcao24 && icao24 !== this.targetIcao24) return false;
                    if (this.targetCallsign && trimmed !== this.targetCallsign) return false;
                    
                    return true;
                });
                
                console.log(`Found ${netJetsFlights.length} NetJets flights`);
                
                // If tracking specific aircraft, show if it was found
                if (this.targetIcao24 || this.targetCallsign) {
                    if (netJetsFlights.length === 0) {
                        console.log(`Target aircraft not found in current data`);
                    } else {
                        const flight = netJetsFlights[0];
                        console.log(`Found target: ${flight[1]?.trim()} (${flight[0]})`);
                    }
                }
                
                for (const state of netJetsFlights) {
                    await this.processFlightUpdate(state);
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                
                console.log(`\nWaiting ${updateInterval / 1000} seconds until next update...`);
                
            } catch (error) {
                console.error('Error in monitoring loop:', error);
            }
        };
        
        await monitor();
        
        setInterval(monitor, updateInterval);
    }
}

async function main() {
    const tracker = new FlightWeatherTracker({
        dynamoTablePrefix: 'FlightWeather',
        awsRegion: 'us-east-2',
        proxyUrl: 'http://localhost:3001/api/flights',
        
        // Track by ICAO24 hex identifier
        targetIcao24: 'aae34c',  // Set to null to track all flights
        
        // Track by callsign (leave null if using ICAO24)
        // targetCallsign: 'EJA800',
    });
    
    await tracker.runMonitoringLoop(90000); // 90 seconds
}

module.exports = FlightWeatherTracker;

if (require.main === module) {
    main().catch(console.error);
}