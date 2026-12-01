// Vercel Serverless Function: Proxy Google Maps Routes API v2 (TRAFFIC_AWARE_OPTIMAL)
// Set GOOGLE_MAPS_API_KEY di Vercel Environment Variables agar status Lancar/Padat/Macet otomatis live.

function parseSeconds(durationStr) {
  if (!durationStr) return 0;
  return parseInt(String(durationStr).replace('s', ''), 10) || 0;
}

function worstSpeedCategory(intervals = []) {
  if (!Array.isArray(intervals) || intervals.length === 0) return 'NORMAL';
  if (intervals.some((i) => i.speed === 'TRAFFIC_JAM')) return 'TRAFFIC_JAM';
  if (intervals.some((i) => i.speed === 'SLOW')) return 'SLOW';
  return 'NORMAL';
}

function densityFromGoogleRatio(delayRatio, speedCategory) {
  if (speedCategory === 'TRAFFIC_JAM' || delayRatio >= 1.55) return 'Macet';
  if (speedCategory === 'SLOW' || delayRatio >= 1.18) return 'Padat';
  return 'Lancar';
}

function summarizeLeg(leg) {
  const liveSec = parseSeconds(leg?.duration);
  const staticSec = Math.max(1, parseSeconds(leg?.staticDuration));
  const delayRatio = Number((liveSec / staticSec).toFixed(2));
  const speedCategory = worstSpeedCategory(leg?.travelAdvisory?.speedReadingIntervals);
  const density_level = densityFromGoogleRatio(delayRatio, speedCategory);
  return {
    liveMinutes: Math.max(1, Math.round(liveSec / 60)),
    staticMinutes: Math.max(1, Math.round(staticSec / 60)),
    delayMinutes: Math.max(0, Math.round((liveSec - staticSec) / 60)),
    delayRatio,
    speedCategory,
    density_level,
  };
}

async function queryComputeRoutes(apiKey, body) {
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask':
        'routes.duration,routes.staticDuration,routes.travelAdvisory.speedReadingIntervals,routes.legs.duration,routes.legs.staticDuration,routes.legs.travelAdvisory.speedReadingIntervals',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Google Routes API ${res.status}`);
  const data = await res.json();
  const route = data?.routes?.[0];
  if (!route) throw new Error('Route not found');
  return route;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return res.status(200).json({ configured: false });
  }

  try {
    const [cisaruaRoute, jagorawiRoute, sentulRoute] = await Promise.all([
      queryComputeRoutes(apiKey, {
        origin: { location: { latLng: { latitude: -6.6542, longitude: 106.8695 } } },
        intermediates: [
          { location: { latLng: { latitude: -6.6638, longitude: 106.8998 } } },
          { location: { latLng: { latitude: -6.6889, longitude: 106.9502 } } },
        ],
        destination: { location: { latLng: { latitude: -6.7052, longitude: 106.9896 } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      }),
      queryComputeRoutes(apiKey, {
        origin: { location: { latLng: { latitude: -6.5715, longitude: 106.8495 } } },
        destination: { location: { latLng: { latitude: -6.6542, longitude: 106.8695 } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      }),
      queryComputeRoutes(apiKey, {
        origin: { location: { latLng: { latitude: -6.5715, longitude: 106.8495 } } },
        intermediates: [{ location: { latLng: { latitude: -6.6152, longitude: 106.8858 } } }],
        destination: { location: { latLng: { latitude: -6.6638, longitude: 106.8998 } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      }),
    ]);

    const legs = cisaruaRoute.legs || [];
    return res.status(200).json({
      configured: true,
      source: 'Google Maps Traffic Live (Auto WIB)',
      segments: {
        gadog: summarizeLeg(legs[0] || cisaruaRoute),
        pasarcisarua: summarizeLeg(legs[1] || cisaruaRoute),
        puncakpass: summarizeLeg(legs[2] || cisaruaRoute),
      },
      corridors: {
        1: summarizeLeg(cisaruaRoute),
        2: summarizeLeg(jagorawiRoute),
        3: summarizeLeg(sentulRoute),
      },
    });
  } catch (err) {
    return res.status(200).json({
      configured: false,
      error: err?.message || 'Google Maps API error',
    });
  }
}
