import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({region: "us-east-1"});
const ddbDocClient = DynamoDBDocumentClient.from(client);

export const handler = async (event) => {
  try {

    const tableName = "Planes";

    const command = new ScanCommand({ TableName: tableName });
    const data = await ddbDocClient.send(command);

    return {
      statusCode: 200,
      headers: { "Access-Control-Allow-Origin": "*" }, // This wil need to chnage eventually when I secure the call to the database
      body: JSON.stringify(data.Items),
    };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }
};
