const DEFAULT_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 7500;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }

  let payload;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    !payload.snapshot ||
    typeof payload.snapshot !== 'object'
  ) {
    return jsonResponse({ error: 'Missing operational snapshot payload' }, 400);
  }

  const locale = payload.locale === 'fr' ? 'fr' : 'en';
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;

  if (!apiKey) {
    return jsonResponse({ source: 'fallback', configured: false }, 200);
  }

  const {
    activeVehicles = 0,
    totalVehicles = 0,
    criticalContainers = 0,
    damagedContainers = 0,
    totalContainers = 0,
    inProgressRoutes = 0,
    openMaintenance = 0,
    overdueMaintenance = 0,
    topCriticalZones = [],
  } = payload.snapshot;

  const prompt = [
    'You are the SWIS municipal solid waste dispatch advisor for Casablanca, Morocco.',
    `Respond ONLY in ${locale === 'fr' ? 'French' : 'English'} with a concise 2-sentence executive operational summary (plain text, no markdown bullets).`,
    `Metrics: ${activeVehicles}/${totalVehicles} active vehicles,`,
    `${criticalContainers}/${totalContainers} critical containers (>=80% fill),`,
    `${damagedContainers} damaged containers,`,
    `${inProgressRoutes} routes in progress,`,
    `${openMaintenance} open maintenance orders (${overdueMaintenance} overdue).`,
    Array.isArray(topCriticalZones) && topCriticalZones.length > 0
      ? `Priority zones: ${topCriticalZones.slice(0, 4).join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 220,
        },
      }),
      signal: controller.signal,
    });

    if (!geminiRes.ok) {
      return jsonResponse({ source: 'fallback', configured: true }, 200);
    }

    const data = await geminiRes.json();
    const summary = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!summary) {
      return jsonResponse({ source: 'fallback', configured: true }, 200);
    }

    return jsonResponse(
      {
        source: 'gemini',
        configured: true,
        model,
        summary,
      },
      200,
    );
  } catch {
    return jsonResponse({ source: 'fallback', configured: true }, 200);
  } finally {
    clearTimeout(timer);
  }
}
