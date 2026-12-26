import { forDescribing } from './image.ts';

export interface Description {
  description: string;
  tags: string[];
}

const MESSAGES: Record<string, string> = {
  not_configured: 'AI descriptions are switched off on this site. Searching by colour still works.',
  region: 'AI descriptions aren’t available in your country. Searching by colour still works.',
  busy: 'Too many photos at once. Wait a minute, then open a photo and choose “Describe it”.',
  failed: 'Some photos couldn’t be described. Open one and choose “Describe it” to try again.',
};

export class DescribeError extends Error {
  /** True when trying the next photo would fail the same way. */
  readonly stop: boolean;

  constructor(code: string) {
    super(MESSAGES[code] ?? MESSAGES.failed);
    this.stop = code !== 'failed';
  }
}

export async function describePhoto(photo: Blob): Promise<Description> {
  let response: Response;
  try {
    response = await fetch('/api/describe', {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: await forDescribing(photo),
    });
  } catch {
    throw new DescribeError('failed');
  }
  // Netlify's own rate limiter answers 429 without our JSON body.
  if (response.status === 429) throw new DescribeError('busy');
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new DescribeError(MESSAGES[body?.error] ? body.error : 'failed');
  if (!body) throw new DescribeError('not_configured');
  return body;
}
