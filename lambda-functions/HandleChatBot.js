import { GoogleGenerativeAI } from "@google/generative-ai";

export const handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "OPTIONS,POST"
  };

  try {

    //create gemini instance
    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_KEY
    );

    //define what model is going to be used, probably should change to a better paid version
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const body = JSON.parse(event.body || "{}");

    //create default prompt if the user gives nothing
    const userMessage = body.prompt || "Give me the current time in UTC";

    //Full prompt to gemini AI proabaly should edit based on needs when this goes to production
    const fullPrompt = `You are a formatting expert and I need you to format dates into UTC 
    and only respond with the formatted timestamp for the current year 2025. Here is an example of how the UTC timestamp should be returned: '20251008T1700'. If no time is mentioned return null in the json for timestamp
    Also include the weather type either wind or precipitation if wind isn't specified return precipitation for weather. 
    If a plane or flight id number is mentioned please return the id number is as plane if not return null as plane in the json.
    Also if a time other than the top or half hour is given please round to nearest hour or 30 minutes. Only respond with the formatted timestamp and weather type and plane in a json format one key for timestamp one key for weather type. 
    Please don't give me anything else just the timestamp
    ${userMessage}`; 


    const result = await model.generateContent(fullPrompt);
    let raw = result.response.text().trim();

    //To format the response from Gemini
    raw = raw.replace(/```json/gi, "").replace(/```/g, "").trim();

    const parsed = JSON.parse(raw);

    return { //return the respsone from gemini
      statusCode: 200,
      headers,
      body: JSON.stringify({ data: parsed })
    };
  } catch (err) {
    console.error(err);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};
