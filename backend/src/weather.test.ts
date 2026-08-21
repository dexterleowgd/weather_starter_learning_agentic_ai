import { afterEach, describe, expect, it, vi } from 'vitest';
import { SingaporeWeatherClient } from './weather.js';

describe('SingaporeWeatherClient condition forecast', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('retrieves the forecast and weather metrics nearest to the requested location', async () => {
    const readingPayload = (bishanValue: number, bedokValue: number, timestamp: string) => ({
      code: 0,
      data: {
        stations: [
          {
            id: 'bedok-station',
            name: 'Bedok',
            location: { latitude: 1.321, longitude: 103.924 },
          },
          {
            id: 'bishan-station',
            name: 'Bishan',
            location: { latitude: 1.350772, longitude: 103.839 },
          },
        ],
        readings: [
          {
            timestamp,
            data: [
              { stationId: 'bedok-station', value: bedokValue },
              { stationId: 'bishan-station', value: bishanValue },
            ],
          },
        ],
      },
      errorMsg: '',
    });
    const responses: Record<string, object> = {
      'two-hr-forecast': {
        code: 0,
        data: {
          area_metadata: [
            {
              name: 'Bedok',
              label_location: { latitude: 1.321, longitude: 103.924 },
            },
            {
              name: 'Bishan',
              label_location: { latitude: 1.350772, longitude: 103.839 },
            },
          ],
          items: [
            {
              update_timestamp: '2026-08-15T16:36:28+08:00',
              timestamp: '2026-08-15T16:30:00+08:00',
              valid_period: { text: '4.30 pm to 6.30 pm' },
              forecasts: [
                { area: 'Bedok', forecast: 'Light Rain' },
                { area: 'Bishan', forecast: 'Partly Cloudy (Day)' },
              ],
            },
          ],
        },
        errorMsg: '',
      },
      'air-temperature': readingPayload(31.5, 30.1, '2026-08-15T16:40:00+08:00'),
      'relative-humidity': readingPayload(62.4, 70.2, '2026-08-15T16:40:00+08:00'),
      rainfall: readingPayload(0.2, 1.4, '2026-08-15T16:35:00+08:00'),
      'wind-speed': readingPayload(5.8, 4.1, '2026-08-15T16:40:00+08:00'),
      'wind-direction': readingPayload(55, 170, '2026-08-15T16:40:00+08:00'),
      uv: {
        code: 0,
        data: {
          records: [
            {
              timestamp: '2026-08-15T16:00:00+08:00',
              updatedTimestamp: '2026-08-15T16:11:03+08:00',
              index: [{ hour: '2026-08-15T16:00:00+08:00', value: 3 }],
            },
          ],
        },
        errorMsg: '',
      },
      psi: {
        code: 0,
        data: {
          regionMetadata: [
            {
              name: 'east',
              labelLocation: { latitude: 1.35735, longitude: 103.94 },
            },
            {
              name: 'central',
              labelLocation: { latitude: 1.35735, longitude: 103.82 },
            },
          ],
          items: [
            {
              timestamp: '2026-08-15T16:00:00+08:00',
              updatedTimestamp: '2026-08-15T16:45:00+08:00',
              readings: {
                psi_twenty_four_hourly: { east: 52, central: 48 },
              },
            },
          ],
        },
        errorMsg: '',
      },
      pm25: {
        code: 0,
        data: {
          regionMetadata: [
            {
              name: 'east',
              labelLocation: { latitude: 1.35735, longitude: 103.94 },
            },
            {
              name: 'central',
              labelLocation: { latitude: 1.35735, longitude: 103.82 },
            },
          ],
          items: [
            {
              timestamp: '2026-08-15T16:00:00+08:00',
              updatedTimestamp: '2026-08-15T16:45:00+08:00',
              readings: {
                pm25_one_hourly: { east: 15, central: 11 },
              },
            },
          ],
        },
        errorMsg: '',
      },
      'twenty-four-hr-forecast': {
        code: 0,
        data: {
          records: [
            {
              timestamp: '2026-08-15T17:31:00+08:00',
              updatedTimestamp: '2026-08-15T17:41:19+08:00',
              general: {
                temperature: { low: 25, high: 33 },
              },
              periods: [
                {
                  timePeriod: { text: '6 pm 15 Aug to 6 am 16 Aug' },
                  regions: {
                    east: { text: 'Light Rain', code: 'LR' },
                    central: { text: 'Partly Cloudy (Night)', code: 'PN' },
                  },
                },
                {
                  timePeriod: { text: '6 am to Midday 16 Aug' },
                  regions: {
                    east: { text: 'Thundery Showers', code: 'TL' },
                    central: { text: 'Partly Cloudy (Day)', code: 'PC' },
                  },
                },
              ],
            },
          ],
        },
        errorMsg: '',
      },
      '4-day-weather-forecast': {
        items: [
          {
            update_timestamp: '2026-08-15T17:00:00+08:00',
            timestamp: '2026-08-15T17:00:00+08:00',
            forecasts: [
              {
                date: '2026-08-16',
                forecast: 'Thundery Showers',
                temperature: { low: 25, high: 33 },
              },
              {
                date: '2026-08-17',
                forecast: 'Partly Cloudy',
                temperature: { low: 26, high: 34 },
              },
            ],
          },
        ],
        api_info: { status: 'healthy' },
      },
    };
    const fetchMock = vi.fn().mockImplementation(async (input: string | URL | Request) => {
      const endpoint = String(input).split('/').at(-1) ?? '';
      const payload = responses[endpoint];
      return new Response(JSON.stringify(payload ?? {}), {
        status: payload ? 200 : 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = new SingaporeWeatherClient({
      baseUrl: 'https://weather.example',
    });
    const snapshot = await client.getCurrentWeather(1.35, 103.84);

    expect(fetchMock).toHaveBeenCalledTimes(11);
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(
      expect.arrayContaining(
        [
          'two-hr-forecast',
          'air-temperature',
          'relative-humidity',
          'rainfall',
          'wind-speed',
          'wind-direction',
          'uv',
          'psi',
          'pm25',
          'twenty-four-hr-forecast',
        ].map((endpoint) => `https://weather.example/v2/real-time/api/${endpoint}`),
      ),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.data.gov.sg/v1/environment/4-day-weather-forecast',
      expect.any(Object),
    );
    expect(snapshot).toMatchObject({
      condition: 'Partly Cloudy (Day)',
      area: 'Bishan',
      observed_at: '2026-08-15T17:41:19+08:00',
      valid_period_text: '4.30 pm to 6.30 pm',
      source: 'api-open.data.gov.sg',
      temperature_c: 31.5,
      humidity_percent: 62.4,
      rainfall_mm: 0.2,
      wind_speed_knots: 5.8,
      wind_direction_degrees: 55,
      uv_index: 3,
      psi_twenty_four_hourly: 48,
      pm25_one_hourly: 11,
      air_quality_region: 'central',
      forecast_low_c: 25,
      forecast_high_c: 33,
      forecast_periods: [
        { label: '6 pm 15 Aug to 6 am 16 Aug', forecast: 'Partly Cloudy (Night)' },
        { label: '6 am to Midday 16 Aug', forecast: 'Partly Cloudy (Day)' },
      ],
      daily_forecast: [
        {
          date: '2026-08-16',
          forecast: 'Thundery Showers',
          temperature_low_c: 25,
          temperature_high_c: 33,
        },
        {
          date: '2026-08-17',
          forecast: 'Partly Cloudy',
          temperature_low_c: 26,
          temperature_high_c: 34,
        },
      ],
    });
  });

  it('keeps successful data when individual provider endpoints fail', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: string | URL | Request) => {
      const endpoint = String(input).split('/').at(-1);
      if (
        endpoint === 'air-temperature' ||
        endpoint === 'psi' ||
        endpoint === 'twenty-four-hr-forecast' ||
        endpoint === '4-day-weather-forecast'
      ) {
        return new Response('unavailable', { status: 503 });
      }
      if (endpoint === 'two-hr-forecast') {
        return new Response(
          JSON.stringify({
            code: 0,
            data: {
              area_metadata: [
                {
                  name: 'Bedok',
                  label_location: { latitude: 1.321, longitude: 103.924 },
                },
                {
                  name: 'Bishan',
                  label_location: { latitude: 1.350772, longitude: 103.839 },
                },
              ],
              items: [
                {
                  update_timestamp: '2026-08-15T16:36:28+08:00',
                  timestamp: '2026-08-15T16:30:00+08:00',
                  valid_period: { text: '4.30 pm to 6.30 pm' },
                  forecasts: [
                    { area: 'Bedok', forecast: 'Light Rain' },
                    { area: 'Bishan', forecast: 'Partly Cloudy (Day)' },
                  ],
                },
              ],
            },
            errorMsg: '',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          code: 0,
          data: {
            stations: [
              {
                id: 'bishan',
                location: { latitude: 1.35, longitude: 103.84 },
              },
            ],
            readings: [
              {
                timestamp: '2026-08-15T16:40:00+08:00',
                data: [{ stationId: 'bishan', value: 12 }],
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const snapshot = await new SingaporeWeatherClient({
      baseUrl: 'https://weather.example',
    }).getCurrentWeather(1.35, 103.84);

    expect(snapshot).toMatchObject({
      condition: 'Partly Cloudy (Day)',
      area: 'Bishan',
      temperature_c: null,
      humidity_percent: 12,
      rainfall_mm: 12,
      wind_speed_knots: 12,
      wind_direction_degrees: 12,
      psi_twenty_four_hourly: null,
      pm25_one_hourly: null,
      air_quality_region: null,
      forecast_low_c: null,
      forecast_high_c: null,
      forecast_periods: [],
      daily_forecast: [],
    });
  });

  it('falls back to an unavailable condition when the provider cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network unavailable')));

    const client = new SingaporeWeatherClient({
      baseUrl: 'https://weather.example',
    });

    await expect(client.getCurrentWeather(1.35, 103.84)).resolves.toMatchObject({
      condition: 'Unavailable',
      area: null,
      valid_period_text: null,
    });
  });
});
