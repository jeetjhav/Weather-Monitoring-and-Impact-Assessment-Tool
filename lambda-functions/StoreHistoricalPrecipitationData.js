import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import https from "https";

const s3 = new S3Client({ region: "us-east-2" });
const BUCKET = process.env.BUCKET_NAME;
const APPID = process.env.OPENWEATHER_API_KEY;

//Get one tile from the weather api
function fetchTile(layer, z, x, y) {
  const url = `https://tile.openweathermap.org/map/${layer}/${z}/${x}/${y}.png?appid=${APPID}`;
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    }).on("error", reject);
  });
}

export const handler = async (event) => {
  try {
    //If bucket or the open weather api key doesn't exist throw an error
    if (!BUCKET || !APPID) throw new Error("BUCKET or APPID not set!");

    const layer = process.env.LAYER; //what weather layer we are trying to query from open weather
    const z = 2; //handle the zoom could be changed but right now its low for storage reasons
    const numTiles = 2 ** z; // number of tiles base on the zoom


    //https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString
    //https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace
    const timestamp = new Date().toISOString().slice(0,16).replace(/[-:]/g, "");
    console.log(`Fetching world tiles for layer ${layer} at zoom ${z} (${numTiles}x${numTiles} tiles)`);

    //run through each tile in the square grid and store the single tile under the the key: z=zoom, then normal x,y coords
    for (let y = 0; y < numTiles; y++) {
      for (let x = 0; x < numTiles; x++) {
        const tile = await fetchTile(layer, z, x, y);

        const key = `${layer}/${timestamp}/${z}_${x}_${y}.png`;
        
        await s3.send(new PutObjectCommand({
          Bucket: BUCKET,
          Key: key,
          Body: tile,
          ContentType: "image/png"
        }));

        console.log(`Uploaded tile: ${key}`);
      }
    }

    return { statusCode: 200, body: JSON.stringify({ message: "World tiles uploaded", timestamp }) };

  } catch (err) { //catch any error the occurs
    console.error("Lambda error:", err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};