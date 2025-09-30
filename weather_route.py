import requests
import json
from datetime import datetime
import time
from typing import List, Tuple, Dict, Optional
import concurrent.futures
from dataclasses import dataclass, asdict
from decimal import Decimal
import boto3
from botocore.exceptions import ClientError

@dataclass
class WeatherData:
    latitude: float
    longitude: float
    waypoint_number: int
    temperature_f: float = 0.0
    condition: str = ""
    wind_speed_kt: float = 0.0
    wind_direction: int = 0
    humidity: float = 0.0
    visibility_miles: float = 0.0
    precipitation_chance: float = 0.0
    precipitation_type: str = "None"
    pressure_mb: float = 0.0
    dew_point_f: float = 0.0
    cloud_coverage: str = ""
    timestamp: str = ""

class SimpleFlightWeatherMonitor:
    def __init__(self, dynamodb_table_name: str = "PinToPinWeather", 
                 aws_region: str = "us-east-2"):
        self.headers = {'User-Agent': 'ambekarr@msu.edu'}
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
        # Initialize DynamoDB
        self.dynamodb_table_name = dynamodb_table_name
        self.aws_region = aws_region
        self.dynamodb = boto3.resource('dynamodb', region_name=aws_region)
        self.dynamodb_client = boto3.client('dynamodb', region_name=aws_region)
        self.table = None

    def create_dynamodb_table(self):
        try:
            # Checks if table exists
            self.dynamodb_client.describe_table(TableName = self.dynamodb_table_name)
            self.table = self.dynamodb.Table(self.dynamodb_table_name)
            return True
        except ClientError as e:
            print(f"Error checking table: {e}")
            return False

    def convert_floats_to_decimal(self, obj):
        if isinstance(obj, float):
            return Decimal(str(obj))
        elif isinstance(obj, dict):
            new_dict = {}
            for k, v in obj.items():
                new_dict[k] = self.convert_floats_to_decimal(v)
            return new_dict
        elif isinstance(obj, list):
            new_list = []
            for item in obj:
                new_list.append(self.convert_floats_to_decimal(item))
            return new_list

        return obj

    #self, List[WeatherData, Tuple[float, float], Tuple[float, float], str
    def save_to_dynamodb(self, weather_reports, origin_coords, dest_coords, flight_id):
        if not self.table:
            print("DynamoDB table not initialized")
            return False

        if not weather_reports:
            print("No weather data to save")
            return False

        # Generate flight_id if not provided
        if not flight_id:
            flight_id = f"flight_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        print(f"\nSaving {len(weather_reports)} waypoints to DynamoDB")
        print(f"Flight ID: {flight_id}")

        try:
            with self.table.batch_writer() as batch:
                for weather in weather_reports:
                    item = {
                        'airplanerouteweather': f"{flight_id}_wp{weather.waypoint_number}",
                        'waypoint_number': weather.waypoint_number,
                        'latitude': weather.latitude,
                        'longitude': weather.longitude,
                        'origin_lat': origin_coords[0],
                        'origin_lon': origin_coords[1],
                        'dest_lat': dest_coords[0],
                        'dest_lon': dest_coords[1],
                        'temperature_f': weather.temperature_f,
                        'condition': weather.condition,
                        'wind_speed_kt': weather.wind_speed_kt,
                        'wind_direction': weather.wind_direction,
                        'humidity': weather.humidity,
                        'visibility_miles': weather.visibility_miles,
                        'precipitation_chance': weather.precipitation_chance,
                        'precipitation_type': weather.precipitation_type,
                        'pressure_mb': weather.pressure_mb,
                        'dew_point_f': weather.dew_point_f,
                        'cloud_coverage': weather.cloud_coverage,
                        'timestamp': weather.timestamp,
                        'recorded_at': datetime.now().isoformat()
                    }
                    
                    item = self.convert_floats_to_decimal(item)
                    batch.put_item(Item = item)
            
            print(f" Successfully saved {len(weather_reports)} waypoints to DynamoDB")
            return True
        
        except ClientError as e:
            print(f"Error saving to DynamoDB: {e}")
            return False

    def generate_waypoints(self, origin_lat: float, origin_lon: float,
                           dest_lat: float, dest_lon: float,
                           num_waypoints: int = 10):
        if num_waypoints < 2:
            raise ValueError("Must have at least 2 waypoints")

        waypoints = []
        for i in range(num_waypoints):
            fraction = i / (num_waypoints - 1) if num_waypoints > 1 else 0
            lat = origin_lat + fraction * (dest_lat - origin_lat)
            lon = origin_lon + fraction * (dest_lon - origin_lon)
            waypoints.append((lat, lon))

        return waypoints

    def get_weather_at_point(self, lat: float, lon: float, waypoint_num: int):
        try:
            points_url = f"https://api.weather.gov/points/{lat},{lon}"
            points_response = self.session.get(points_url, timeout=15)

            if points_response.status_code != 200:
                print(f" Could not get weather data for waypoint {waypoint_num} at {lat:.3f}, {lon:.3f}")
                return None

            points_data = points_response.json()
            forecast_office = points_data['properties']['gridId']
            grid_x = points_data['properties']['gridX']
            grid_y = points_data['properties']['gridY']
            gridpoint_url = f"https://api.weather.gov/gridpoints/{forecast_office}/{grid_x},{grid_y}"
            forecast_hourly_url = points_data['properties']['forecastHourly']

            gridpoint_response = self.session.get(gridpoint_url, timeout=15)
            forecast_response = self.session.get(forecast_hourly_url, timeout=15)

            weather = WeatherData(
                latitude=lat,
                longitude=lon,
                waypoint_number=waypoint_num,
                timestamp=datetime.now().isoformat()
            )

            if gridpoint_response.status_code == 200:
                gridpoint_data = gridpoint_response.json()
                self.extract_gridpoint_weather(weather, gridpoint_data)

            if forecast_response.status_code == 200:
                forecast_data = forecast_response.json()
                self.extract_forecast_weather(weather, forecast_data)

            return weather

        except Exception as e:
            print(f"Error getting weather for waypoint {waypoint_num}: {e}")
            return None

    def extract_gridpoint_weather(self, weather: WeatherData, gridpoint_data: dict):
        props = gridpoint_data.get('properties', {})

        if 'temperature' in props:
            temp_c = self.get_current_value(props['temperature'])
            if temp_c is not None:
                weather.temperature_f = round(temp_c * 9 / 5 + 32, 1)

        if 'windSpeed' in props:
            wind_ms = self.get_current_value(props['windSpeed'])
            if wind_ms is not None:
                weather.wind_speed_kt = round(wind_ms * 1.94384, 1)

        if 'windDirection' in props:
            wind_dir = self.get_current_value(props['windDirection'])
            if wind_dir is not None:
                weather.wind_direction = int(wind_dir)

        if 'relativeHumidity' in props:
            humidity = self.get_current_value(props['relativeHumidity'])
            if humidity is not None:
                weather.humidity = round(humidity, 1)

        if 'visibility' in props:
            vis_m = self.get_current_value(props['visibility'])
            if vis_m is not None:
                weather.visibility_miles = round(vis_m * 0.000621371, 1)

        if 'probabilityOfPrecipitation' in props:
            precip_prob = self.get_current_value(props['probabilityOfPrecipitation'])
            if precip_prob is not None:
                weather.precipitation_chance = round(precip_prob, 1)

        if 'pressure' in props:
            pressure_pa = self.get_current_value(props['pressure'])
            if pressure_pa is not None:
                weather.pressure_mb = round(pressure_pa / 100, 1)

        if 'dewpoint' in props:
            dew_c = self.get_current_value(props['dewpoint'])
            if dew_c is not None:
                weather.dew_point_f = round((dew_c) * 9 / 5 + 32, 1)

    def extract_forecast_weather(self, weather: WeatherData, forecast_data: dict):
        periods = forecast_data.get('properties', {}).get('periods', [])
        if periods:
            current_period = periods[0]
            weather.condition = current_period.get('shortForecast', 'Unknown')

            condition_lower = weather.condition.lower()
            if any(word in condition_lower for word in ['rain', 'shower', 'drizzle']):
                weather.precipitation_type = "Rain"
            elif any(word in condition_lower for word in ['snow', 'flurries', 'blizzard']):
                weather.precipitation_type = "Snow"
            elif any(word in condition_lower for word in ['thunderstorm', 'storm']):
                weather.precipitation_type = "Thunderstorm"
            elif any(word in condition_lower for word in ['sleet', 'ice', 'freezing']):
                weather.precipitation_type = "Ice/Sleet"
            elif any(word in condition_lower for word in ['fog', 'mist']):
                weather.precipitation_type = "Fog/Mist"
            else:
                weather.precipitation_type = "Clear"

            if any(word in condition_lower for word in ['clear', 'sunny']):
                weather.cloud_coverage = "Clear"
            elif any(word in condition_lower for word in ['partly', 'scattered']):
                weather.cloud_coverage = "Partly Cloudy"
            elif any(word in condition_lower for word in ['mostly', 'broken']):
                weather.cloud_coverage = "Mostly Cloudy"
            elif any(word in condition_lower for word in ['overcast', 'cloudy']):
                weather.cloud_coverage = "Overcast"
            else:
                weather.cloud_coverage = "Variable"

    def get_current_value(self, data_series: dict) -> Optional[float]:
        if not data_series or 'values' not in data_series:
            return None
        try:
            values = data_series['values']
            if values and len(values) > 0:
                return values[0]['value']
        except Exception:
            pass
        return None

    def monitor_flight_route(self, origin_lat, origin_lon, dest_lat, dest_lon,
                             num_waypoints = 10, max_workers = 5, save_to_db = True):
        print(f"Monitoring weather along route:")
        print(f"Origin: {origin_lat:.4f}, {origin_lon:.4f}")
        print(f"Destination: {dest_lat:.4f}, {dest_lon:.4f}")
        print(f"Waypoints: {num_waypoints}")

        waypoints = self.generate_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, num_waypoints)
        weather_reports = []

        with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
            future_to_waypoint = {
                executor.submit(self.get_weather_at_point, lat, lon, i): (lat, lon, i)
                for i, (lat, lon) in enumerate(waypoints)
            }

            for future in concurrent.futures.as_completed(future_to_waypoint):
                lat, lon, waypoint_num = future_to_waypoint[future]
                try:
                    weather = future.result()
                    if weather:
                        weather_reports.append(weather)
                        print(f"Waypoint {waypoint_num}: {weather.condition} at {lat:.3f}, {lon:.3f}")
                    else:
                        print(f"Waypoint {waypoint_num}: No data at {lat:.3f}, {lon:.3f}")
                except Exception as e:
                    print(f"Waypoint {waypoint_num}: Error - {e}")

                time.sleep(0.1)

        weather_reports.sort(key=lambda x: x.waypoint_number)
        print(f"Weather monitoring complete: {len(weather_reports)}/{num_waypoints} waypoints successful")

        # Save to DynamoDB if requested
        if save_to_db and weather_reports:
            self.save_to_dynamodb(weather_reports, (origin_lat, origin_lon), (dest_lat, dest_lon), None)

        return weather_reports

    def display_weather_report(self, weather_reports: List[WeatherData]):
        if not weather_reports:
            print("No weather data to display")
            return

        print(f"\n{'=' * 100}")
        print(f"FLIGHT ROUTE WEATHER REPORT")
        print(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')}")
        print(f"{'=' * 100}")

        print(
            f"{'WP':<3} {'Lat/Lon':<20} {'Temp°F':<8} {'Condition':<20} {'Wind':<12} {'Humid%':<7} {'Vis mi':<7} {'Precip%':<8}")
        print(f"{'-' * 100}")

        for weather in weather_reports:
            wind_str = f"{weather.wind_speed_kt:.0f}kt@{weather.wind_direction:03d}°" if weather.wind_speed_kt > 0 else "Calm"
            pos_str = f"{weather.latitude:.3f}, {weather.longitude:.3f}"

            print(f"{weather.waypoint_number:<3} {pos_str:<20} {weather.temperature_f:<8.1f} "
                  f"{weather.condition[:19]:<20} {wind_str:<12} {weather.humidity:<7.1f} "
                  f"{weather.visibility_miles:<7.1f} {weather.precipitation_chance:<8.0f}")

        print(f"\nROUTE SUMMARY:")
        temps = [w.temperature_f for w in weather_reports if w.temperature_f != 0]
        winds = [w.wind_speed_kt for w in weather_reports if w.wind_speed_kt != 0]
        humidity_vals = [w.humidity for w in weather_reports if w.humidity != 0]

        if temps:
            print(f"Temperature: {min(temps):.1f}°F to {max(temps):.1f}°F (avg: {sum(temps) / len(temps):.1f}°F)")
        if winds:
            print(f"Wind Speed: {min(winds):.0f}kt to {max(winds):.0f}kt (avg: {sum(winds) / len(winds):.0f}kt)")
        if humidity_vals:
            print(f"Humidity: {min(humidity_vals):.0f}% to {max(humidity_vals):.0f}% (avg: {sum(humidity_vals) / len(humidity_vals):.0f}%)")

        high_wind = [w for w in weather_reports if w.wind_speed_kt > 25]
        precipitation = [w for w in weather_reports if w.precipitation_chance > 50]
        low_vis = [w for w in weather_reports if 0 < w.visibility_miles < 5]

        if high_wind or precipitation or low_vis:
            print(f"\nRisk Areas:")
            if high_wind:
                print(f"High Winds (>25kt): {len(high_wind)} waypoints")
            if precipitation:
                print(f"Precipitation (>50%): {len(precipitation)} waypoints")
            if low_vis:
                print(f"Low Visibility (<5mi): {len(low_vis)} waypoints")


def main():
    monitor = SimpleFlightWeatherMonitor(
        dynamodb_table_name="PinToPinWeather",
        aws_region="us-east-2"  # Ohio region
    )

    monitor.create_dynamodb_table()

    print("Flight Weather Monitor")
    print("=" * 50)

    # Detroit coordinates: 42.2124, -83.3534
    # Memphis coordinates: 35.0424, -89.9767
    # Las Vegas coordinates: 36.079921, -115.150140

    origin_lat, origin_lon = 42.2124, -83.3534
    dest_lat, dest_lon = 36.0799, -115.1501
    num_waypoints = 20

    weather_reports = monitor.monitor_flight_route(
        origin_lat, origin_lon, 
        dest_lat, dest_lon, 
        num_waypoints,
        save_to_db = True 
    )

    monitor.display_weather_report(weather_reports)


if __name__ == "__main__":
    main()