import type { Context } from '@netlify/functions';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateContent = vi.fn();
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const { default: handler } = await import('../netlify/functions/describe.ts');

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const send = (body: BodyInit = JPEG, country: string | undefined = 'PH') =>
  handler(
    new Request('https://example.com/api/describe', { method: 'POST', body }),
    { geo: { country: country ? { code: country } : undefined } } as Context,
  );
const reply = (value: unknown) => generateContent.mockResolvedValue({ text: JSON.stringify(value) });

beforeEach(() => {
  generateContent.mockReset();
  vi.unstubAllEnvs();
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  vi.stubEnv('GEMINI_PAID_TIER', '');
  vi.stubEnv('GEMINI_MODEL', '');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/describe', () => {
  it('returns a tidy description and tags', async () => {
    reply({ description: ' A cat on a wall. ', tags: ['Cat', 'cat ', '', 7, 'wall'] });
    const response = await send();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ description: 'A cat on a wall.', tags: ['cat', 'wall'] });
  });

  it('uses the configured model', async () => {
    reply({ description: 'x', tags: [] });
    vi.stubEnv('GEMINI_MODEL', 'other-model');
    await send();
    expect(generateContent.mock.calls[0][0].model).toBe('other-model');
  });

  it('says so when there is no API key', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const response = await send();
    expect([response.status, await response.json()]).toEqual([503, { error: 'not_configured' }]);
  });

  it.each(['DE', 'GB', 'CH'])('is off in %s on the free tier', async (country) => {
    expect((await send(JPEG, country)).status).toBe(403);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('is off on the free tier when the country is unknown', async () => {
    expect((await handler(new Request('https://e.com', { method: 'POST', body: JPEG }), {} as Context)).status).toBe(403);
  });

  it('works everywhere on the paid tier', async () => {
    vi.stubEnv('GEMINI_PAID_TIER', 'true');
    reply({ description: 'x', tags: [] });
    expect((await send(JPEG, 'DE')).status).toBe(200);
  });

  it.each([
    ['same-origin', 200],
    ['same-site', 403],
    ['cross-site', 403],
  ])('answers %s browser requests with %i', async (site, status) => {
    reply({ description: 'x', tags: [] });
    const request = new Request('https://example.com/api/describe', {
      method: 'POST',
      body: JPEG,
      headers: { 'Sec-Fetch-Site': site },
    });
    const response = await handler(request, { geo: { country: { code: 'PH' } } } as Context);
    expect(response.status).toBe(status);
    expect(generateContent).toHaveBeenCalledTimes(status === 200 ? 1 : 0);
  });

  it('rejects anything that is not a JPEG', async () => {
    expect((await send('<svg></svg>')).status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('rejects large files', async () => {
    expect((await send(new Uint8Array(1_500_001))).status).toBe(413);
  });

  it('passes on rate limits', async () => {
    generateContent.mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
    expect((await send()).status).toBe(429);
  });

  it.each([{ tags: [] }, { description: '', tags: [] }, { description: 'x', tags: 'y' }])(
    'fails cleanly on an unexpected answer: %j',
    async (value) => {
      reply(value);
      const response = await send();
      expect([response.status, await response.json()]).toEqual([502, { error: 'failed' }]);
    },
  );
});
