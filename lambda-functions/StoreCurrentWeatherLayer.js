import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({ region: "us-east-2" });

const BUCKET_NAME = process.env.BUCKET_NAME;
const CURRENT_WEATHER_FOLDER = process.env.CURRENT_WEATHER_FOLDER;
const OPEN_WEATHER_API_KEY = process.env.OPEN_WEATHER_API_KEY;

export const handler = async (event) => {
  try {
    //All the layers that can be queryed from open weather api
    const layers = ["precipitation", "clouds", "temp", "pressure", "wind"];
    const z = 0;
    const x = 0;
    const y = 0;

    for (const layer of layers) {
      //call the open weather api for each layer as one tile
      const tileUrl = `https://tile.openweathermap.org/map/${layer}/${z}/${x}/${y}.png?appid=${OPEN_WEATHER_API_KEY}`;

      const response = await fetch(tileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${layer} tile: ${response.status}`);

      }
      const buffer = await response.arrayBuffer();

      // Send to s3 to cache the tiles to reduce open weather calls
      const s3Key = `${CURRENT_WEATHER_FOLDER}/${layer}.png`;
      await s3.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: Buffer.from(buffer),
        ContentType: "image/png",
      }));

      console.log(`Updated tile: ${s3Key}`);
    }

    return { statusCode: 200, body: `All tiles updated: ${layers.join(", ")}` };

  } catch (err) { //catch any errors if there are any
    console.error(err);
    return { statusCode: 500, body: `Error: ${err.message}` };
  }
};
