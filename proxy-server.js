require('dotenv').config();
const http = require('http');
const https = require('https');
const { URL } = require('url');

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb');

const AWS_REGION = process.env.AWS_REGION || 'us-east-2';
const WX_TABLE  = process.env.WX_TABLE  || 'PinToPinWeather';

const awsCreds =
  (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY)
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID.trim(),
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY.trim(),
        sessionToken: process.env.AWS_SESSION_TOKEN
          ? process.env.AWS_SESSION_TOKEN.trim()
          : undefined,
      }
    : undefined;

const ddb    = new DynamoDBClient({ region: AWS_REGION, credentials: awsCreds });
const ddbDoc = DynamoDBDocumentClient.from(ddb);

/* -------------------- Risk scoring -------------------- */
function scoreWaypoint(w) {
  let pts = 0;

  // precip / convective
  if (w.precipitation_type === 'Thunderstorm') pts += 60;
  else if (w.precipitation_type === 'Ice/Sleet' && (w.precipitation_chance || 0) >= 30) pts += 40;
  else if ((w.precipitation_type === 'Rain' || w.precipitation_type === 'Snow') && (w.precipitation_chance || 0) >= 50) pts += 25;

  // wind
  if ((w.wind_speed_kt || 0) >= 35) pts += 35;
  else if ((w.wind_speed_kt || 0) >= 25) pts += 20;

  // visibility
  const vis = w.visibility_miles ?? 999;
  if (vis > 0 && vis <= 3) pts += 35;
  else if (vis <= 5) pts += 15;

  // cloud coverage proxy for ceiling
  const cc = (w.cloud_coverage || '').toLowerCase();
  if (cc === 'overcast' || cc === 'mostly cloudy') pts += 10;
  else if (cc === 'partly cloudy') pts += 5;

  // icing window (temp + any precip)
  const t = w.temperature_f;
  if (
    t != null && t >= 23 && t <= 36 &&
    w.precipitation_type && w.precipitation_type !== 'None' && w.precipitation_type !== 'Clear'
  ) {
    pts += 30;
  }

  // fog (temp-dew spread)
  if (w.temperature_f != null && w.dew_point_f != null) {
    const spread = Math.abs(w.temperature_f - w.dew_point_f);
    if (spread <= 4) pts += 20;
    else if (spread <= 7) pts += 10;
  }

  return pts;
}
const labelFromPoints = (p) => (p >= 70 ? 'high' : p >= 35 ? 'medium' : 'low');

/* -------------------- OpenSky OAuth -------------------- */
const CLIENT_ID     = 'jeetjhav-api-client';
const CLIENT_SECRET = '5NWSbrSvpR4Y8vb15dtii58IPQ08ZOZz';

let accessToken = null;
let tokenExpiry = null;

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
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const tokenData = JSON.parse(data);
          if (tokenData.access_token) {
            accessToken = tokenData.access_token;
            tokenExpiry = Date.now() + (29 * 60 * 1000); // 29 min
            console.log('OAuth2 token obtained successfully');
            resolve(accessToken);
          } else {
            reject(new Error('No access token in response'));
          }
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function ensureValidToken() {
  if (!accessToken || (tokenExpiry && Date.now() >= tokenExpiry)) {
    console.log('Getting new OAuth2 token...');
    await getAccessToken();
  }
  return accessToken;
}

async function makeOpenSkyRequest(path) {
  const token = await ensureValidToken();
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'opensky-network.org',
      path,
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => resolve({ statusCode: res.statusCode, data }));
    });
    req.on('error', reject);
    req.end();
  });
}

/* -------------------- Helpers for WX table -------------------- */
// Extracts "YYYYMMDD_HHMMSS" from "flight_YYYYMMDD_HHMMSS_wp4"
function extractBatchKey(s) {
  const m = /^flight_(\d{8})_(\d{6})_wp\d+$/i.exec(String(s || ''));
  return m ? `${m[1]}_${m[2]}` : null;
}

// Groups items by batch and returns items for the latest batch
function pickLatestBatch(items) {
  const byKey = new Map();
  for (const it of items) {
    const key = extractBatchKey(it.airplanerouteweather);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(it);
  }
  if (!byKey.size) return [];
  const latestKey = [...byKey.keys()].sort().pop(); // lexicographic works for YYYYMMDD_HHMMSS
  return byKey.get(latestKey) || [];
}

/* -------------------- HTTP server -------------------- */
const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }

  // Parse URL
  let parsedUrl;
  try { parsedUrl = new URL(req.url, 'http://localhost'); }
  catch { parsedUrl = { pathname: req.url, searchParams: new Map() }; }

  // Flights proxy
  if (req.url === '/api/flights') {
    try {
      console.log('Proxying request to OpenSky API...');
      const result = await makeOpenSkyRequest('/api/states/all');
      res.writeHead(result.statusCode, { 'Content-Type': 'application/json' });
      res.end(result.data);
    } catch (error) {
      console.error('Error proxying request:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Proxy error: ' + error.message }));
    }
    return;
  }

  // Weather risk
  if (req.method === 'GET' && parsedUrl.pathname === '/api/flight-risk') {
    try {
      const flightId      = parsedUrl.searchParams.get('flight_id');
      const callsign      = parsedUrl.searchParams.get('callsign');
      const explicitPrefix= parsedUrl.searchParams.get('prefix'); // NEW: direct batch

      if (!flightId && !callsign && !explicitPrefix) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'flight_id, callsign, or prefix required' }));
      }

      // Pull a page and then subset locally
      const scan = await ddbDoc.send(new ScanCommand({ TableName: WX_TABLE, Limit: 1000 }));
      let items = scan.Items || [];

      // 1) flight_id → prefix match "FL123_"
      if (flightId) {
        const prefix = `${flightId}_`;
        items = items.filter(it => String(it.airplanerouteweather || '').startsWith(prefix));
      }

      // 2) explicit batch prefix → "flight_YYYYMMDD_HHMMSS"
      if (!items.length && explicitPrefix) {
        const want = `${explicitPrefix}_`; // batch prefixes end with "_"
        items = items.filter(it => String(it.airplanerouteweather || '').startsWith(want));
      }

      // 3) callsign fallback → if table doesn’t store callsign, use latest batch
      if (!items.length && callsign) {
        items = pickLatestBatch(scan.Items || []);
      }

      if (!items.length) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ status: 'no-data' }));
      }

      // Score the chosen set
      let maxPts = 0;
      for (const it of items) maxPts = Math.max(maxPts, scoreWaypoint(it));
      const label = labelFromPoints(maxPts);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        status: 'ok',
        overall: { overall_label: label, max_points: maxPts },
        sampleSize: items.length
      }));
    } catch (error) {
      console.error('flight-risk error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'flight-risk failed' }));
    }
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  GET /api/flights - Proxies to OpenSky API with OAuth2 authentication');
  console.log('  GET /api/flight-risk?flight_id=FL123 | &callsign=EJA123 | &prefix=flight_YYYYMMDD_HHMMSS');
});
