require('dotenv').config();
const express = require('express');
const AWS = require('aws-sdk');
const cors = require('cors');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

AWS.config.update({
    region: process.env.AWS_REGION || 'us-east-2',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});

const docClient = new AWS.DynamoDB.DocumentClient();

app.get('/api/flight-data/:icao24', async (req, res) => {
    const { icao24 } = req.params;

    if (!icao24) {
        return res.status(400).json({ error: 'ICAO24 is required' });
    }

    try {
        const tableName = `FlightWeather_${icao24.toLowerCase()}`;
        console.log(`Fetching data from table: ${tableName}`);
        const params = { TableName: tableName };
        const result = await docClient.scan(params).promise();

        if (!result.Items || result.Items.length === 0) {
            return res.status(404).json({
                error: `No data found for aircraft ${icao24}`,
                items: []
            });
        }

        const sortedData = result.Items.sort((a, b) =>
            new Date(a.timestamp) - new Date(b.timestamp)
        );
        console.log(`Found ${sortedData.length} records`);

        res.json({
            icao24: icao24,
            count: sortedData.length,
            data: sortedData
        });

    } catch (error) {
        console.error(error);
        if (error.code === 'ResourceNotFoundException') {
            return res.status(404).json({
                error: `Table for aircraft ${icao24} not found`,
                items: []
            });
        }

        res.status(500).json({
            error: error.message || 'Failed to fetch flight data'
        });
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`Flight data API server running on http://localhost:${PORT}`);
    console.log(`AWS Region: ${process.env.AWS_REGION}`);
    console.log(`Credentials configured: ${process.env.AWS_ACCESS_KEY_ID ? 'Yes' : 'No'}`);
});