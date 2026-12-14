const axios = require('axios');

const OPEN_METEO_URL = process.env.METEO_API_URL || 'https://api.open-meteo.com/v1/forecast';
const CACHE_TTL_MS = Number(process.env.METEO_CACHE_TTL_MS) || 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = Number(process.env.METEO_TIMEOUT_MS) || 7000;

const meteoCache = new Map();

class MeteoServiceError extends Error {
  constructor(message, statusCode = 503, details = null) {
    super(message);
    this.name = 'MeteoServiceError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const WMO_DESCRIPTIONS = {
  0: 'Cielo despejado',
  1: 'Mayormente despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Niebla',
  48: 'Niebla con escarcha',
  51: 'Llovizna ligera',
  53: 'Llovizna moderada',
  55: 'Llovizna intensa',
  61: 'Lluvia ligera',
  63: 'Lluvia moderada',
  65: 'Lluvia fuerte',
  80: 'Chubascos ligeros',
  81: 'Chubascos moderados',
  82: 'Chubascos violentos',
  95: 'Tormenta eléctrica',
  96: 'Tormenta con granizo ligero',
  99: 'Tormenta con granizo fuerte'
};

function describeWeatherCode(code) {
  return WMO_DESCRIPTIONS[code] || `Condición meteorológica (código ${code ?? 'N/A'})`;
}

function normalizeOpenMeteoResponse(raw, latitud, longitud) {
  const current = raw.current || {};
  const daily = raw.daily || {};
  const hourly = raw.hourly || {};

  const pronosticoDiario = (daily.time || []).map((fecha, idx) => ({
    fecha,
    temp_max_c: daily.temperature_2m_max?.[idx] ?? null,
    temp_min_c: daily.temperature_2m_min?.[idx] ?? null,
    precipitacion_mm: daily.precipitation_sum?.[idx] ?? 0,
    probabilidad_lluvia_max_pct: daily.precipitation_probability_max?.[idx] ?? null,
    viento_max_kmh: daily.wind_speed_10m_max?.[idx] ?? null,
    codigo_clima: daily.weather_code?.[idx] ?? null,
    descripcion_clima: describeWeatherCode(daily.weather_code?.[idx])
  }));

  const pronosticoHorario24h = (hourly.time || []).slice(0, 24).map((hora, idx) => ({
    hora,
    temperatura_c: hourly.temperature_2m?.[idx] ?? null,
    humedad_relativa_pct: hourly.relative_humidity_2m?.[idx] ?? null,
    precipitacion_mm: hourly.precipitation?.[idx] ?? 0,
    probabilidad_lluvia_pct: hourly.precipitation_probability?.[idx] ?? null,
    viento_kmh: hourly.wind_speed_10m?.[idx] ?? null
  }));

  return {
    fuente: 'open-meteo',
    coordenadas: {
      latitud: Number(latitud),
      longitud: Number(longitud)
    },
    zona_horaria: raw.timezone || 'UTC',
    obtenido_en: new Date().toISOString(),
    desde_cache: false,
    actual: {
      temperatura_c: current.temperature_2m ?? null,
      humedad_relativa_pct: current.relative_humidity_2m ?? null,
      precipitacion_mm: current.precipitation ?? 0,
      lluvia_mm: current.rain ?? 0,
      viento_kmh: current.wind_speed_10m ?? 0,
      rafagas_kmh: current.wind_gusts_10m ?? 0,
      codigo_clima: current.weather_code ?? null,
      descripcion_clima: describeWeatherCode(current.weather_code)
    },
    pronostico_diario: pronosticoDiario,
    pronostico_horario_24h: pronosticoHorario24h
  };
}

async function fetchWithRetry(url, params, retries = 1) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await axios.get(url, { params, timeout: REQUEST_TIMEOUT_MS });
    } catch (err) {
      lastError = err;
      const status = err.response?.status;
      // No reintentar errores 4xx de parámetros inválidos
      if (status && status >= 400 && status < 500) {
        break;
      }
    }
  }
  throw lastError;
}

/**
 * Obtiene y normaliza el clima actual y pronóstico desde Open-Meteo (RQF18, RNF021).
 * Implementa caché en memoria con fallback ante fallos del servicio externo.
 */
async function obtenerClimaPorCoordenadas(latitud, longitud, dias = 7) {
  const lat = Number(latitud);
  const lon = Number(longitud);
  const forecastDays = Math.min(Math.max(Number(dias) || 7, 1), 16);

  if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new MeteoServiceError('Coordenadas geográficas inválidas para consulta meteorológica.', 400);
  }

  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)},${forecastDays}`;
  const cached = meteoCache.get(cacheKey);
  const now = Date.now();

  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return { ...cached.data, desde_cache: true };
  }

  const params = {
    latitude: lat,
    longitude: lon,
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation',
      'rain',
      'wind_speed_10m',
      'wind_gusts_10m',
      'weather_code'
    ].join(','),
    hourly: [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation_probability',
      'precipitation',
      'wind_speed_10m'
    ].join(','),
    daily: [
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'weather_code'
    ].join(','),
    forecast_days: forecastDays,
    timezone: 'auto'
  };

  try {
    const response = await fetchWithRetry(OPEN_METEO_URL, params, 1);
    const normalized = normalizeOpenMeteoResponse(response.data, lat, lon);
    meteoCache.set(cacheKey, { timestamp: now, data: normalized });
    return normalized;
  } catch (error) {
    if (cached) {
      return {
        ...cached.data,
        desde_cache: true,
        advertencia: 'Servicio meteorológico externo no disponible temporalmente; retornando datos en caché.'
      };
    }

    throw new MeteoServiceError(
      'No fue posible obtener datos del servicio meteorológico externo (Open-Meteo).',
      error.response?.status === 400 ? 400 : 503,
      error.message
    );
  }
}

module.exports = {
  obtenerClimaPorCoordenadas,
  MeteoServiceError
};
