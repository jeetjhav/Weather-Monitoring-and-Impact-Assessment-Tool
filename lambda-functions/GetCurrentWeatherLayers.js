import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({ region: "us-east-2" });
const BUCKET = process.env.BUCKET_NAME;
const TILE_EXPIRATION = 300; // 5 minutes

export const handler = async (event) => {
  try {
    //get the layer parameter
    const layer = event.queryStringParameters?.layer;
    if (!layer) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing 'layer' query parameter" }),
      };
    }

    const key = `current-weather/${layer}.png`;

    //create a signed url that gets the image (weather tile) and set the time before it expires 
    const signedUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
      }),
      { expiresIn: TILE_EXPIRATION }
    );

    return { //return the signed url to the image
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        layer,
        url: signedUrl,
      }),
    };
  } catch (err) { //catch any errors if there are any
    console.error(err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
