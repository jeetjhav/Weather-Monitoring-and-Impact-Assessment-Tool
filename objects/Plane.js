
//Class that describes a plane in our system
class Plane{

    
    constructor(plane_data){
        this.Id = plane_data.id;
        this.Longitude = plane_data.longitude;
        this.Latitude = plane_data.latitude;
        this.Altitude = plane_data.altitude;
        this.Origin = plane_data.origin;
        this.Destination = plane_data.destination;
        this.WeatherHistory = plane_data.weather_history;
        this.Risk = null;
        
        //Need to add more attributes depending on what can be returned
        //I think maybe we mannually store each plane in the fleet in the database then update as they are in the air.
    }

    calculate_risk(incoming_weather_data){

        //additional logic based on the give parameters by NetJets
        return risk;
    }

    updateFromNewData(data){
        Object.assign(this, data); // this function will automatically updates the object without creating a new object (W3schools)
    }


}