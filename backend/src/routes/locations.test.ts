import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { WeatherProviderError, type WeatherSnapshot } from '../weather.js';

const weather: WeatherSnapshot = {
  condition: 'Cloudy',
  observed_at: '2026-05-04T00:00:00Z',
  source: 'test',
  area: 'Bishan',
  valid_period_text: 'Now',
  temperature_c: 29,
  humidity_percent: 80,
  rainfall_mm: 0,
  wind_speed_knots: 4,
  wind_direction_degrees: 180,
  forecast_low_c: 25,
  forecast_high_c: 32,
  uv_index: 7,
  psi_twenty_four_hourly: 42,
  pm25_one_hourly: 9,
  air_quality_region: 'central',
  forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
  daily_forecast: [
    { date: '2026-05-04', forecast: 'Cloudy', temperature_low_c: 25, temperature_high_c: 32 },
  ],
};

describe('locations API', () => {
  let tempDir: string;
  let app: Awaited<ReturnType<typeof import('../server.js').createApp>>;
  const getCurrentWeather =
    vi.fn<(latitude: number, longitude: number) => Promise<WeatherSnapshot>>();

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'weather-starter-test-'));
    process.env.DATABASE_PATH = join(tempDir, 'weather.db');
    process.env.LOG_LEVEL = 'silent';

    const { createApp } = await import('../server.js');
    app = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: { getCurrentWeather },
    });
  });

  beforeEach(async () => {
    const { resetStore } = await import('../db.js');
    await resetStore();
    getCurrentWeather.mockReset();
    getCurrentWeather.mockResolvedValue(weather);
  });

  afterAll(async () => {
    const { closeDatabase } = await import('../db.js');
    closeDatabase();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('lists no locations when the store is empty', async () => {
    await request(app).get('/api/locations').expect(200, { locations: [] });
  });

  it('refreshes weather when a location is created', async () => {
    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    expect(response.body).toMatchObject({
      id: 1,
      latitude: 1.35,
      longitude: 103.85,
      weather: {
        condition: 'Cloudy',
        area: 'Bishan',
        temperature_c: 29,
        psi_twenty_four_hourly: 42,
        pm25_one_hourly: 9,
        air_quality_region: 'central',
        forecast_low_c: 25,
        forecast_high_c: 32,
        forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
        daily_forecast: [
          {
            date: '2026-05-04',
            forecast: 'Cloudy',
            temperature_low_c: 25,
            temperature_high_c: 32,
          },
        ],
      },
    });
    expect(getCurrentWeather).toHaveBeenCalledWith(1.35, 103.85);

    const listResponse = await request(app).get('/api/locations').expect(200);
    expect(listResponse.body.locations).toHaveLength(1);
    expect(listResponse.body.locations[0].weather.condition).toBe('Cloudy');
    expect(listResponse.body.locations[0].weather).toMatchObject({
      psi_twenty_four_hourly: 42,
      pm25_one_hourly: 9,
      air_quality_region: 'central',
      forecast_low_c: 25,
      forecast_high_c: 32,
      forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
      daily_forecast: [
        {
          date: '2026-05-04',
          forecast: 'Cloudy',
          temperature_low_c: 25,
          temperature_high_c: 32,
        },
      ],
    });
  });

  it.each([
    [{}, 'latitude and longitude are required'],
    [
      { latitude: 1, longitude: 103.85 },
      'Coordinates must be within Singapore (lat 1.1-1.5, lon 103.6-104.1)',
    ],
    [
      { latitude: 1.35, longitude: 104.2 },
      'Coordinates must be within Singapore (lat 1.1-1.5, lon 103.6-104.1)',
    ],
  ])('rejects invalid create payload %#', async (payload, detail) => {
    await request(app).post('/api/locations').send(payload).expect(422, { detail });
    expect(getCurrentWeather).not.toHaveBeenCalled();
  });

  it('rejects a duplicate location', async () => {
    const payload = { latitude: 1.35, longitude: 103.85 };

    await request(app).post('/api/locations').send(payload).expect(201);
    await request(app).post('/api/locations').send(payload).expect(409, {
      detail: 'Location already exists',
    });

    expect(getCurrentWeather).toHaveBeenCalledTimes(1);
  });

  it('keeps a newly created location when its initial weather refresh fails', async () => {
    getCurrentWeather.mockRejectedValueOnce(new WeatherProviderError('provider unavailable'));

    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    expect(response.body).toMatchObject({
      latitude: 1.35,
      longitude: 103.85,
      weather: {
        condition: 'Not refreshed',
        source: 'not-refreshed',
      },
    });
  });

  it('gets a saved location by id', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    const response = await request(app).get(`/api/locations/${created.body.id}`).expect(200);
    expect(response.body).toEqual(created.body);
  });

  it('returns 404 when getting a location that does not exist', async () => {
    await request(app).get('/api/locations/999999').expect(404, {
      detail: 'Location not found',
    });
  });

  it('refreshes weather for a saved location', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);
    getCurrentWeather.mockClear();

    const response = await request(app)
      .post(`/api/locations/${created.body.id}/refresh`)
      .expect(200);

    expect(response.body.weather).toEqual(weather);
    expect(getCurrentWeather).toHaveBeenCalledOnce();
    expect(getCurrentWeather).toHaveBeenCalledWith(1.35, 103.85);
  });

  it('returns 502 when a manual weather refresh fails', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);
    getCurrentWeather.mockRejectedValueOnce(new WeatherProviderError('provider unavailable'));

    await request(app).post(`/api/locations/${created.body.id}/refresh`).expect(502, {
      detail: 'provider unavailable',
    });
  });

  it('returns 404 without calling weather when refreshing a missing location', async () => {
    await request(app).post('/api/locations/999999/refresh').expect(404, {
      detail: 'Location not found',
    });
    expect(getCurrentWeather).not.toHaveBeenCalled();
  });

  it('deletes a saved location', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.36, longitude: 103.86 })
      .expect(201);

    await request(app).delete(`/api/locations/${created.body.id}`).expect(204);
    await request(app).get(`/api/locations/${created.body.id}`).expect(404);

    const listResponse = await request(app).get('/api/locations').expect(200);
    expect(listResponse.body.locations).not.toContainEqual(
      expect.objectContaining({ id: created.body.id }),
    );
  });

  it('returns 404 when deleting a location that does not exist', async () => {
    await request(app).delete('/api/locations/999999').expect(404, {
      detail: 'Location not found',
    });
  });

  it.each(['0', '-1', 'not-an-id'])(
    'returns 404 when deleting invalid location id %s',
    async (id) => {
      await request(app).delete(`/api/locations/${id}`).expect(404, {
        detail: 'Location not found',
      });
    },
  );
});
