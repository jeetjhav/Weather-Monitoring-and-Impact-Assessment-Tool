# NetJets Capstone Project : Weather Monitoring and Impact Assessment Tool.

## Abstract 

This program showcases NetJets' flight with colors for the associated risk level the plane is in. The program reads and visualizes the weather parameters to determine risk levels and build associated risk zones. We also can view these flights from a historical database.  

## How to run the program 

In a terminal, run the following command `node proxy-server.js`. 
Then open another terminal and run the following command `cd Website`. 
Once you run cd Website, type the following command `npm run dev`. 
You may need to run `npm install` first.  

Click on (Local: http://localhost:5173/) and you will be directed to the webapp. 

## How to replace API keys  

**Google API Key**

Go to https://aistudio.google.com/ and create an API key to use for the chat bot (can choose from multiple plans) 

**OpenWeather API Key**

Go to https://openweathermap.org/api and create and API key (can choose from multiple plans) 

**FlightAware API Key**

Go to https://www.flightaware.com/commercial/aeroapi/ and create an API key (can choose from multiple plans) 

Adding a payment method will be required but choosing ‘Personal’ tier provides you with free $5 credit per month. 

**Open Sky API Key**

Go to https://opensky-network.org/data/aircraft and create and API key (can choose from multiple plans) 

**Open Meteo API Key**

Open Meteo does not need an account to access it. As such, no changes need to be made. 

**Map tiler API**

To use the satellite map, make a free account on https://www.maptiler.com/ Go to standard maps. Click Satellite map and copy the raster tiler.  


## Upon Opening the Program 
The map will oppen as planes will load in batches. Please wait as the flights load into the program.
### Zone View (main map view)
- You can zoom in the map and out by scrolling or clicking the + and – icons. 
- You can move side to side by dragging across the screen.  
- Bottom left is the Atlas for risk of colors. 
- On the left are the zone and weather overlays that you can choose from. 
- You can build a zone in different regions. 

![Dashboard Screenshot](Images/zone_view.png)

### Search function 

- Located on the bottom right is the search function.
- You can search for flights by typing their icao #. 
- You can filter flights by risk colors or their call sign. 


![Dashboard Screenshot](Images/search_function.png)

### Search banner 

- Opening a search will bring up a card system of matching flights with relevant flight data. 
- You can directly click the verify flight information button to check the destination with the Flight Aware API. 
- Clicking the card will zoom you into the flight.  

![Dashboard Screenshot](Images/search_banner.png)

### Risk Alert Banner 

- On the top of the map a notification banner will appear if there are risky flights 
- Upon clicking on the notification banner, you will be directed to the risk panel 
- All risky flights and airports will appear in detail 
- You have the option to view airborne or grounded flights, even airports 
- Each flight will have an eta in hours which will help knowing when the flight will encounter the risky conditions 

![Dashboard Screenshot](Images/risk_alertbanner1.png)

![Dashboard Screenshot](Images/risk_alertbanner2.png)

### Plane Popup 

Upon clicking a specific flight, a pop up will appear with information about the risk details of the flight. The following can be seen (from top to bottom):
1. **Airborne status** : whether the flight is airborne or grounded.  
1. **The flight ID** : The flights Callsign, transponder hex, and region 
1. **Current risk** : the weather and risk score where the flight is currently at 
1. **Route risk** : the worst risk score and weather the flight will encounter.  
1. **Route Risk Table** : shows all of the point calculations including the current, midpoints, and destination of the flight with the weather and risk score in each column 

There are also two buttons on the bottom of the popup
- **Verify Flight Information** – Will give the real destination of the flight instead of predicted destination. 
- **Alternative Routes** – Will give a list of airports within a 20-mile radius of the flight with the risk score if the flight were to travel there instead.  

![Dashboard Screenshot](Images/plane_popup.png)

### Airport Popups

When clicking a specific airport, a pop up will appear with informatio.n 
- The weather and risk score of the airport. 
- Inbound flights with eta on when they arrive.

![Dashboard Screenshot](Images/airport_popup.png)

### Zone Map

#### How to use the Zone Map 

The top left panel on the main map will direct you to select the region to build a zone. On selecting the region, polygons will appear over the map and will be filled in with the risk level of that region. The colors are consistent with that of the atlas and the flights. The region can be made more precise and accurate by lowering the risk zone size of the region in the settings menu. This however will use more of the limited amount of OpenWeather calls in a day. 

![Dashboard Screenshot](Images/zone_usage.png)

#### How the Zone map is implemented

Zones are made by accessing a precomputed list of points around a certain region. From there, a square is built around the point based on the size of the degree in settings. These polygons are filled in based on the risk value read at the point.

Unlike flights, zones give a current read of the risk instead of a prospective based one. They tell you which areas are risky to fly over. They update every 90 seconds like the flights. 
 
This implementation was based around the limited amount of free api call we could make with open weather before being charged. On a macro scale of deployment with NetJets weather system, these squares will be much smaller and thus more precise. 

#### Current Flights Zone Map 

The current flights zone map is designed to determine what the risky areas to fly over are based on the routes of every flight. The idea is to identify the essential points to know for risky areas rather than one of a wide degree that covers a region. Points are drawn along the route point on 30-minute intervals and give the readings risk. They are like what is seen on the flight popups route risk table, but these circles are reading the exact point of their center while the flights risk table will use the point based off the region points center. There are checks to avoid drawing circles that overlap too much. 

![Dashboard Screenshot](Images/currentflights_zonemap.png)

### The Demo (Maximized Calls Map)
#### What is the Max map and How is it Implemented 
The Max Map or Demo (Maximized Calls) map provides the user 3 things 

1. A demo version of the zone map that allows the users to see what the zones were to look like if we were to maximize the open Weather API calls. 
1. An easy to distribute “risky areas” map that is typically distributed by Netjets workers across teams.
1. Create risk zones based off daily weather reading instead of current weather readings.

The max map operates the same as the zone maps, but these zones are only generated once every 24 hours. They are stored in local storage and are cached to not reload every 24 hours. The zones can be accessed by loading the max map on the same device in the same browser. The max map uses Open Weather’s One Call service which has a separate limit of 1000 API calls. These calls are all used at once when the zone is generated.  

**NOTE: If two people load up the max map on the same day on seperate devices, a charge will be sent to Open Weathers API holder's card.**

#### How to use the max map 

At the top left of the map screen on the application, there are two buttons for switching between the two map types: Zone and Demo (Maximized Calls). To use the max map simply click the Demo (Maximized calls) button on the top right corner of the screen of the main map.  

![Dashboard Screenshot](Images/maxmap_button.png)

### Weather Overlays 

On the top left of the screen underneath the zone map is the weather overlays. These give a weather map view over the map. These weather maps are current and are sourced from open weather. They are cached in S3. These maps update every 90 seconds. Opening a map will also bring about a legend underneath it.  

![Dashboard Screenshot](Images/weather_overlays.png)

### Navigation menu 

On the top right of the site, there is a hamburger menu. Upon opening the menu, you will find some buttons that link to other pages of the application. 

![Dashboard Screenshot](Images/navigation_menu.png)![Dashboard Screenshot](Images/nav_menu2.png)

1. **Map View**: Returns the User to the landing page of the site with the Zone map 
1. **Historical Records**: Navigates the User to the Historical Records 
1. **Satellite View**: Toggles the satellite map shown below 
1. **Settings**: Opens Settings Modal. Allows adjustments to risk zone sizes and risk determinants.

![Dashboard Screenshot](Images/sat_view.png)

### Settings 

After opening the Settings modal using the navigation menu, the User will see the modal open with options to change the values for risk calculations. The User can also change the zone size and weight of each parameter on the risk scale. Changing the risk zones will also make the points read in the flight path adjust to the center of whatever risk zone it is in (see the region for point function). This means a small risk zone will give more accurate data, while a large risk zone will give less accurate data.  

![Dashboard Screenshot](Images/settings_menu.png)

The formulas are as follows: 

![Dashboard Screenshot](Images/formulas.png)

On Save, only the Zone size changes will be implemented right away. Any calculation changes will only be applied after the 60 second timer for weather/zone reset. 

## Historical Records 

Using the Navigation Menu, to access the Historical Records, you can click the Historical Records button. This should load in a new page that looks like the following: 

![Dashboard Screenshot](Images/historical_records1.png)

On the top left is the Flight Selector. In the textbook labeled ‘Enter ICAO24’, you can enter the hexadecimal ICAO24 value of the plane you wish to reference. If successful, the flight will load, and it will center on it. Otherwise, it will produce an error-load message.  

Please note that for communication between the local app and the AWS data tables the following script must be running: historical-server.js 

To run this script, start from the root file. Then do ‘node historical-server,js’ 

On the top right is the Weather Radar Controls. In the date picker box, you can choose the specific date and time you wish to load the weather. Please note that the time is stored in 30-minute intervals, so it will be rounded to the nearest half-hour. 

After loading in a historical flight successfully, the screen should look like this: 

![Dashboard Screenshot](Images/historical_records2.png)

To remove the flight from the screen you can click the Remove Flight button or put in a new ICAO24 number. 

To cycle through the recorded states of the flight, you can click the green Play button or drag the blue circle slide bar. You can adjust the playback speed by using the speed drop down menu. To move the plane back to its first recorded position in the database, click the grey Reset button. 

You can use the slide-bar feature between the information section and the map to make either area smaller or larger. Pulling down the slide-bar (making the map smaller) will reveal the data section for the historical flight. 

The slide-bar feature looks like this: 

![Dashboard Screenshot](Images/slide_bar.png)

The data section for a historical flight at a given moment looks like this: 

![Dashboard Screenshot](Images/data_section.png) 

If you wish to download the data, as it is present in the AWS database, you can click on the Export CSV button, which should download a CSV file of all the stored data for that plane. 

When loading in a successful historical weather tile using the load precipitation button, it should look like this: 

![Dashboard Screenshot](Images/historical_records3.png)

Just like historical flights, you can use the playback features to play through the loaded weather. All playback features work the same as they do for planes. 

In the case of loading in wind, the screen should look like this: 

Just like historical flights, you can use the playback features to play through the loaded weather. All playback features work the same as they do for planes. 

In the case of loading in wind, the screen should look like this: 

![Dashboard Screenshot](Images/historical_records4.png)

An example of having a flight loaded and weather loaded in for the plane at the time should look something like this: 

![Dashboard Screenshot](Images/historical_records5.png)

## **AWS Lambda Setup**

- AWS Lambda Function - StoreHistoricalPrecipitationData.js
  - Create new AWS Lambda function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name, the OpenWeather API Key, and "layer" (value: "precipitation")
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - Next go to Amazon EventBridge and create a schedule and set the target to this Lambda function
    - Use Cron expression 0/30, \*, \*, \*, ?, \* to trigger this Lambda function to store the precipitation in the S3 bucket for 30 minutes (this can be changed to every minute with 0/1 instead of 0/30
  - Other Notes:
    - To increase image resolution, increase the value of const z on line 25 which is defaulted to 2
    - This will increase the amount of weather tiles stored for that time stamp
    - If function timeout go to "Configuration" -> "General Configuration" and increase the timeout
- AWS Lambda Function - StoreHistoricalWindData.js
  - Create new AWS Lambda function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name, the OpenWeather API Key, and "layer" (value: "wind")
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - Next go to Amazon EventBridge and create a schedule and set the target to this Lambda function
    - Use Cron expression 0/30, \*, \*, \*,?, \* to trigger this Lambda function to store the precipitation in the S3 bucket for 30 minutes (this can be changed to every minute with 0/1 instead of 0/30
  - Other Notes:
    - To increase image resolution, increase the value of const z on line 25 which is defaulted to 2 (This will increase the number of images stored so it will take longer and could cause function timeouts)
    - This will increase the amount of weather tiles stored for that time stamp
    - If function timeout go to "Configuration" -> "General Configuration" and increase the timeout
- AWS Lambda Function - GetHistoricalPrecipitation.js
  - Create new AWS Lambda Function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name and tile expiration (further details in Other Notes)
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - In the "Triggers" tab add a new Trigger using API Gateway using HTTP protocol and the type of security required for the endpoint
  - After the trigger is created there will be an "API endpoint" generated that will be used to invoke the Lambda function
  - Click the "API Gateway:" link and navigate to "CORS" under "Develop" tab and configure CORS
    - **Access-Control-Allow-Origin:** "\*"
    - **Access-Control-Allow-Methods:** "GET"
    - **Access-Control-Expose-Headers:** "\*"
  - Other Notes:
    - The "TILE_EXPIRATION" is in seconds, and it determines the lifetime of the signed URLs returned by the lambda function (set to 300 seconds currently)
- AWS Lambda Function - GetHistoricalWind.js
  - Create new AWS Lambda Function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name and tile expiration (further details in Other Notes)
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - In the "Triggers" tab add a new Trigger using API Gateway using HTTP protocol and the type of security required for the endpoint
  - After the trigger is created there will be an "API endpoint" generated that will be used to invoke the Lambda function
  - Click the "API Gateway:" link and navigate to "CORS" under "Develop" tab and configure CORS
    - **Access-Control-Allow-Origin:** "\*"
    - **Access-Control-Allow-Methods:** "GET"
    - **Access-Control-Expose-Headers:** "\*"
  - Other Notes:
    - The "TILE_EXPIRATION" is in seconds, and it determines the lifetime of the signed URLs returned by the lambda function (set to 300 seconds currently)
- AWS Lambda Function - GetCurrentWeatherLayers.js
  - Create new AWS Lambda Function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name and tile expiration (further details in Other Notes)
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - In the "Triggers" tab add a new Trigger using API Gateway using HTTP protocol and the type of security required for the endpoint
  - After the trigger is created there will be an "API endpoint" generated that will be used to invoke the Lambda function
  - Click the "API Gateway:" link and navigate to "CORS" under "Develop" tab and configure CORS
    - **Access-Control-Allow-Origin:** "\*"
    - **Access-Control-Allow-Methods:** "GET"
    - **Access-Control-Expose-Headers:** "\*"
  - Other Notes:
    - The "TILE_EXPIRATION" is in seconds, and it determines the lifetime of the signed URLs returned by the lambda function (set to 300 seconds currently)
- AWS Lambda Function - StoreCurrentWeatherLayers.js
  - Create new AWS Lambda Function and paste the code into index.mjs
  - In the configuration tab add environment variables for the AWS S3 bucket name, the current weather folder in S3 bucket (current-weather), tile expiration (further details in Other Notes), and OpenWeather API key
  - In the permissions tab click the "Execution Role" then "Add Permissions" then "Attach Policies" and add "AmazonS3FullAccess" policy
  - Next go to Amazon EventBridge and create a schedule and set the target to this Lambda function
    - Use fixed rate of 1 minute to store each current weather tile every minute (can be changed)
- AWS Lambda Function - HandleChatBot.js
  - Create new AWS Lambda Function and paste the code into index.mjs
  - Refer to [GOOGLE AI README](?tab=t.fqr8nqqqr600) for further details on using Gemini
  - In the configuration tab add environment variables for the Gemini AI API Key
  - In the "Triggers" tab add a new Trigger using API Gateway using HTTP protocol and the type of security required for the endpoint
  - After the trigger is created there will be an "API endpoint" generated that will be used to invoke the Lambda function
  - Click the "API Gateway:" link and navigate to "CORS" under "Develop" tab and configure CORS
    - **Access-Control-Allow-Origin:** "\*"
    - **Access-Control-Allow-Methods:** "POST"
    - **Access-Control-Allow-Headers:** "content-type"
  - Other Notes:
    - The prompt is set up and working in the code base, but it can be changed and edited to fit needs

##References and Acknowledgements 

### AI usage. 

AI was used to generate the precomputed list of points used in the risk zone implementation. We were given permission to do this with our TA. Generating the precomputed list would be very time consuming as zones in 1 degree have well over 1000 points for each region. These lists can be seen in the `constants.js` file 

### Leaflet Library 

The main map is from the leaflet API. We chose this because of its compatibility with mobile devices. Planes and weather are overlayed as map tiles. Many of the features such as popups and lines work in Leaflets system.  

### Geodesic Line Implementation 

The leaflet library does not allow their polyline function to draw geodesic lines because of their Mercator-based projection. Because of this we used an import that can be accessed here https://github.com/henrythasler/Leaflet.Geodesic . Importantly, our points were all geodesic based, but Leaflet’s Polyline function would draw it as a straight line before this implementation. We did get permission from our sponsor and TA to use this. 

### SVG source 

The svg for the plane and the precipitation icons were not ours. These were from sources that were free and available to the public. The precipitation icons were from meteoicons i went to implement and animate when I saw they were available publicly.   

- Plane svg Source: https://www.svgrepo.com/svg/73949/airplane 

- Animated Precipitation SVG Source: https://github.com/basmilius/weather-icons. 

### Open Meteo usage 

Open meteo is used to call the wind direction. This was a later discovery that was not fully implemented due to time constraints. The wind direction is given in degrees and is colored based on the severity of wind speed or wind gust. Further implementation of Open Meteo is recommended. 

### License and other References 

- SVG Sourcing 
- Plane svg Source: https://www.svgrepo.com/svg/73949/airplane 
- Animated Precipitation SVG Source: https://github.com/basmilius/weather-icons 
- Base Map is from Leaflet Library 
- The Satellite Map is given from Map Tiler API 
- Wind Direction from Open Meteo 
- All other Weather data from Open Weather API 
- CSV file of airport data from OurAirports 
- Geodesic lines sourced from https://github.com/henrythasler/Leaflet.Geodesic 
- Precomputed lists of points generated from an AI system.  
- The program is built using AWS 
- Information on Chatbot can be seen in the Gemini AI Read Me 

### Potential fall through 
- Flights from the chatbot sometimes don’t populate 
- When using the chatbot to query historical flights, the value in the flight field will populate correctly, but the flight will not load. If this happens click the load flight button and the flight should load 
- Loading up the current flights zone on the map will not work properly until all of the flights have been loaded into the program. Please wait until all flights have loaded in when you start to build the program before building a zone.  

## Authors 

This code was written by:  

**Jeet Jhaveri** 

**Imad Nasser** 

**Joseph Robertson** 

**Sai Morusupalli** 

**Raj Ambekar** 

**Omar Almazrouei** 

 

Our project was Sponsored by NetJets Aviation as part of the MSU CSE Capstone Course

Special thanks to our Project Sponsors: **Amadou Anne, Morgan Schall, Mark Kleinhans** 

Special thanks to our Professor and TA: **Dr. D** and **Griffin Klevering** 

 
 