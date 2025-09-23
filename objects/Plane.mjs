export default class Plane {


  constructor(icao24, callsign, origin_country, region, status,
              altitude_ft, speed_kts, heading, latitude, longitude,
              time_position, last_contact, vertical_rate) {
    this.icao24 = icao24; 
    this.callsign = callsign || "Unknown";
    this.origin_country = origin_country || "Unknown";
    this.region = region || "Unknown";
    this.status = status || "Airborne";
    this.altitude_ft = altitude_ft || null;
    this.speed_kts = speed_kts || null;
    this.heading = heading || 0;
    this.latitude = latitude;
    this.longitude = longitude;
    this.time_position = time_position || null;
    this.last_contact = last_contact || null;
    this.vertical_rate = vertical_rate || null;
  }

  static getRegionFromCallsign(callsign) {
    if (!callsign) return "Unknown";
    if (callsign.startsWith("EJA")) return "NetJets US";
    if (callsign.startsWith("NJE")) return "NetJets Europe";
    if (callsign.startsWith("NJU")) return "NetJets UK";
    if (callsign.startsWith("NEJ")) return "NetJets China";
    return "Unknown";
  }

  static getStatus(on_ground) {
    return on_ground ? "On Ground" : "Airborne";
  }

  static altitudeFt(baro_altitude) {
    //Checks if baro_altitude is not null and then does the calculation
    //If null set baro_altitude to null
    return baro_altitude ? Math.round(baro_altitude * 3.28084) : null;
  }

  static speedKts(velocity) {
    //Checks if velocity is not null and then does the calculation
    //If null set velocity to null
    return velocity ? Math.round(velocity * 1.94384) : null;
  }

  static headingDeg(true_track) {
    //Checks if true_track is not null and then does the calculation
    //If null set true_track to null
    return true_track ? Math.round(true_track) : 0;
  }

  static fromStateArray(state) {
    const [icao24, callsign, origin_country, time_position, last_contact,
           longitude, latitude, baro_altitude, on_ground, velocity,
           true_track, vertical_rate] = state;

    if (!callsign || !latitude || !longitude){
        return null;
    } 

    return new Plane(
      icao24,
      callsign.trim(),
      origin_country,
      Plane.getRegionFromCallsign(callsign.trim()),
      Plane.getStatus(on_ground),
      Plane.altitudeFt(baro_altitude),
      Plane.speedKts(velocity),
      Plane.headingDeg(true_track),
      latitude,
      longitude,
      time_position,
      last_contact,
      vertical_rate
    );
  }
}
