const http = require('http');
const https = require('https');
const { URL } = require('url');

const CLIENT_ID = 'morusup1-api-client';
const CLIENT_SECRET = 'NtSyAsojCbKNL0R3cbOzSLO8UaFg1ilH';
const FLIGHTAWARE_API_KEY = 'hYIAdb2K3RLqgm6fbAF4lCHIju9i4VF0';

let accessToken = null;
let tokenExpiry = null;

// Function to get OAuth2 token
async function getAccessToken() {
    return new Promise((resolve, reject) => {
        const postData = new URLSearchParams({
            grant_type: 'client_credentials',
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET
        }).toString();

        const options = {
            hostname: 'auth.opensky-network.org',
            path: '/auth/realms/opensky-network/protocol/openid-connect/token',
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const tokenData = JSON.parse(data);
                    if (tokenData.access_token) {
                        accessToken = tokenData.access_token;
                        tokenExpiry = Date.now() + (29 * 60 * 1000); // 29 minutes
                        console.log('OAuth2 token obtained successfully');
                        resolve(accessToken);
                    } else {
                        reject(new Error('No access token in response'));
                    }
                } catch (error) {
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.write(postData);
        req.end();
    });
}

// Function to ensure valid token
async function ensureValidToken() {
    if (!accessToken || (tokenExpiry && Date.now() >= tokenExpiry)) {
        console.log('Getting new OAuth2 token...');
        await getAccessToken();
    }
    return accessToken;
}

// Function to make OpenSky API request
async function makeOpenSkyRequest(path) {
    const token = await ensureValidToken();
    
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'opensky-network.org',
            path: path,
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    data: data
                });
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.end();
    });
}

// Create proxy server
const server = http.createServer(async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.url === '/api/flights') {
        try {
            console.log('Proxying request to OpenSky API...');
            const result = await makeOpenSkyRequest('/api/states/all');
            
            res.writeHead(result.statusCode, {
                'Content-Type': 'application/json'
            });
            res.end(result.data);
        } catch (error) {
            console.error('Error proxying request:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Proxy error: ' + error.message }));
        }
    } else if (req.url.startsWith('/api/flightaware/')) {
        const callsign = req.url.replace('/api/flightaware/', '');
        try {
            console.log(`Proxying FlightAware request for ${callsign}...`);
            
            const options = {
                hostname: 'aeroapi.flightaware.com',
                path: `/aeroapi/flights/${callsign}`,
                method: 'GET',
                headers: {
                    'x-apikey': FLIGHTAWARE_API_KEY
                }
            };

            const apiReq = https.request(options, (apiRes) => {
                let data = '';
                apiRes.on('data', (chunk) => {
                    data += chunk;
                });
                apiRes.on('end', () => {
                    res.writeHead(apiRes.statusCode, {
                        'Content-Type': 'application/json'
                    });
                    res.end(data);
                });
            });

            apiReq.on('error', (error) => {
                console.error('FlightAware API error:', error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            });

            apiReq.end();
        } catch (error) {
            console.error('Error proxying FlightAware request:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
        }
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    }
});

const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Proxy server running on http://localhost:${PORT}`);
    console.log('Available endpoints:');
    console.log('  GET /api/flights - OpenSky API');
    console.log('  GET /api/flightaware/{callsign} - FlightAware API');
});
