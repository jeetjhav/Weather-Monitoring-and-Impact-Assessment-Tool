import Plane from "./Plane.mjs";

export const handler = async () => {
  try {
    const response = await fetch("https://opensky-network.org/api/states/all");
    if (!response.ok) throw new Error(`OpenSky request failed: ${response.status}`);

    const data = await response.json();
    const states = data.states || [];
    const netJetsPrefixes = ["EJA", "NJE", "NJU", "NEJ"];


    const planes = states
      .map(state => {
        const callsign = state[1];
        if (!callsign) return null;
        const trimmed = callsign.trim();
        if (!netJetsPrefixes.some(p => trimmed.startsWith(p))) return null;
        return Plane.fromStateArray(state);
      })
      .filter(p => p !== null);

    return {
      statusCode: 200,
      body: JSON.stringify({
        time: data.time,
        planes: planes
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
