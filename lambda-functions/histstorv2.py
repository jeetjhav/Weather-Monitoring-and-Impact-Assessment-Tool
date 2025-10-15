import json
import boto3
import urllib.request
import urllib.parse
from decimal import Decimal
from datetime import datetime, timezone

# set up Dynamodb
dynamodb = boto3.resource('dynamodb')
TABLE_NAME = 'HistoricalPlaneData'
table = dynamodb.Table(TABLE_NAME)

# OpenWeather API call
OPENWEATHER_API_KEY = 'b0719be4bbe6d169ce11f68da94c9e35'
OPENWEATHER_URL = 'https://api.openweathermap.org/data/3.0/onecall'

# OpenSky API call
OPENSKY_URL = 'https://opensky-network.org/api/states/all'

target_planes = ["a82df6", "a65560", "aa8477", "a37e9b", "a8119c", "a76d90", "a618f5",
                 "a75eb4", "a3cd99", "a5cdae", "ad24e1", "ac1934", "aa6a76", "ac02ea", "ad2c4f"]  # Example target planes

# function to be called by lambda to get precipitation
def get_precipitation(weather_data):
    current = weather_data.get("current", {})
    weather_condition = current.get("weather", [])
    if not weather_condition:
        return "None"
    
    main_condition = weather_condition[0].get("main", "").lower()
    description = weather_condition[0].get("description", "").lower()
    
    # Check for rain/snow data in current object
    rain_data = current.get("rain", {})
    snow_data = current.get("snow", {})

    # get precipitation in words
    if "rain" in main_condition or "drizzle" in main_condition or rain_data:
        if "heavy" in description or "extreme" in description or "thunderstorm" in description:
            return "Heavy Rain"
        else:
            return "Rain"
    elif "snow" in main_condition or snow_data:
        return "Snow"
    elif "sleet" in main_condition or "ice pellets" in main_condition:
        return "Sleet"
    elif "freezing" in description and "rain" in description:
        return "Freezing Rain"
    elif "hail" in main_condition:
        return "Hail"
    else: 
        return "None"
    

# calculate risk level
def calc_risk(temp, speed, gust, precip):
    risk = 0

    if gust is None:
        gust = 0
    if speed is None:
        speed = 0
    if temp is None:
        temp = 20  # default to safe temp

    # temp points
    if temp >= 5 and temp <= 36:
        risk += 1
    elif temp > 36 and temp <= 41:
        risk += 3
    elif (temp >= -20 and temp < 5) or (temp > 41 and temp <= 48):
        risk += 5
    elif temp < -20 or temp > 48:
        risk += 8
    
    # wind speed points
    if speed < 8:
        risk += 1
    elif speed >= 8 and speed < 13:
        risk += 3
    elif speed >= 13 and speed < 18:
        risk += 5
    elif speed >= 18:
        risk += 8

    # wind gust points
    if gust < 5:
        risk += 1
    elif gust >= 5 and gust < 8:
        risk += 3
    elif gust >= 8 and gust < 13:
        risk += 5
    elif gust >= 13:
        risk += 8

    # precipitation points
    if precip == "Rain":
        risk += 1
    elif precip == "Heavy Rain":
        risk += 3
    elif precip == "Snow" or precip == "Sleet" or precip == "Freezing Rain":
        risk += 5
    elif precip == "Hail":
        risk += 8

    return risk
    
def lambda_handler(event, context):
    try:
        # call opensky api
        req = urllib.request.Request(OPENSKY_URL)
        with urllib.request.urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode())

        # validate flight data
        if 'states' not in data:
            print("No 'states' key in OpenSky response")
            return {"statusCode": 500, "body": "No flight data"}

        count_logged = 0

        # loop through each flight
        for state in data['states']:
            (
                icao24, callsign, origin_country, time_position, last_contact,
                lon, lat, baro_altitude, on_ground, velocity,
                true_track, vertical_rate
            ) = state[:12]

            # filter out unwanted planes and if plane is not in flight
            if not icao24 or icao24 not in target_planes:
                continue

            if not lat or not lon:
                continue

            if on_ground:
                continue

            # fetch weather data for planes current location
            params = urllib.parse.urlencode({
                "lat": lat,
                "lon": lon,
                "appid": OPENWEATHER_API_KEY,
                "units": "metric",
                "exclude": "minutely,hourly,daily,alerts"
            })
            weather_url = f"{OPENWEATHER_URL}?{params}"

            weather_req = urllib.request.Request(weather_url)
            with urllib.request.urlopen(weather_req, timeout=10) as weather_response:
                weather_data = json.loads(weather_response.read().decode())

            # get table data from json
            current = weather_data.get("current", {}) # first get all current data
            temperature = current.get("temp")
            wind_speed = current.get("wind_speed")
            wind_gust = current.get("wind_gust")
            precipitation = get_precipitation(weather_data)
            risk_level = calc_risk(temperature, wind_speed, wind_gust, precipitation)

            # record timestamp
            timestamp = datetime.now(timezone.utc).isoformat()

            item = {
                "icao24": icao24,
                "datetime": timestamp,
                "location": {"lat": Decimal(str(lat)), "lon": Decimal(str(lon))},
                "weather": {
                    "temperature": Decimal(str(temperature)) if temperature is not None else None,
                    "windSpeed": Decimal(str(wind_speed)) if wind_speed is not None else None,
                    "windGust": Decimal(str(wind_gust)) if wind_gust is not None else None,
                    "precipitation": precipitation
                },
                "risk_level": risk_level
            }

            # insert item into table
            table.put_item(Item=item)
            count_logged += 1

        return {
            "statusCode": 200,
            "body": json.dumps(f"Logged {count_logged} flights")
        }

    except Exception as e:
        print("Error:", str(e))
        return {"statusCode": 500, "body": str(e)}