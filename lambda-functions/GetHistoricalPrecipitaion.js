// index.mjs
import { S3Client, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({ region: "us-east-2" });
const BUCKET = process.env.BUCKET_NAME; //"historical-weather-data-netjets-capstone"
const TILE_EXPIRATION = 300; // signed URL expiration in seconds (5 minutes)


export const handler = async (event) => {
  try {
    //get the timestamp parameter sent from frontend
    const timestamp = event.queryStringParameters?.timestamp;
    if (!timestamp) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing timestamp query parameter" }),
      };
    }

    const prefix = `precipitation/${timestamp}/`;

    // List all tiles for this timestamp
    const command = new ListObjectsV2Command({
      Bucket: BUCKET,
      Prefix: prefix,
    });

    const response = await s3.send(command);

    if (!response.Contents || response.Contents.length === 0) { //error if timestamp is not in s3
      return {
        statusCode: 404,
        body: JSON.stringify({ message: "No tiles found for this timestamp" }),
      };
    }

    //generate signed URLs for each tile
    const tiles = await Promise.all(
      response.Contents.map(async (item) => {
        const key = item.Key; // precipitation/20251001T180011/2_0_0.png (example of a file key)
        const filename = key.split("/").pop(); // 2_0_0.png
        const [zoomStr, xStr, yStr] = filename.replace(".png", "").split("_");

        //get the signed url for the timestamp
        const signedUrl = await getSignedUrl(
          s3,
          new GetObjectCommand({ Bucket: BUCKET, Key: key }),
          { expiresIn: TILE_EXPIRATION }
        );

        return { //return the zoom and coords and the signed url for a timestamp
          zoom: Number(zoomStr),
          x: Number(xStr),
          y: Number(yStr),
          url: signedUrl,
        };
      })
    );

    return { //return the list of signed urls/coords for every timestamp
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        tileSize: 256,
        tiles,
      }),
    };
  } catch (err) {//catch any errors if there are any
    console.error(err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
