import { describe, expect, it } from 'vitest';
import { Audio } from '../src/whatsapp/audio.js';

const config = {
  baseUrl: 'http://ai.test/v1/',
  transcriptionModel: 'm',
  transcriptionApi: 'chat' as const,
  speechVoice: 'alloy',
  speechFormat: 'wav' as const,
  alsoAsTextPattern: 'x',
};

describe('Audio.transcribe (chat)', () => {
  it('sends the voice note as a file part with its real type', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const audio = new Audio(config, 'k', async (url, init) => {
      calls.push({ url: String(url), init: init as RequestInit });
      return Response.json({ choices: [{ message: { content: ' where is my order ' } }] });
    });
    expect(await audio.transcribe(new Uint8Array([1, 2, 3]), 'audio/ogg; codecs=opus')).toBe(
      'where is my order',
    );
    const [call] = calls;
    if (!call) throw new Error('no request');
    expect(call.url).toBe('http://ai.test/v1/chat/completions');
    expect((call.init.headers as Record<string, string>).authorization).toBe('Bearer k');
    const body = JSON.parse(call.init.body as string);
    expect(body.model).toBe('m');
    expect(body.messages[0].content[1]).toEqual({
      type: 'file',
      file: { filename: 'voice-note', file_data: 'data:audio/ogg;base64,AQID' },
    });
  });

  it('throws on an HTTP error', async () => {
    const audio = new Audio(config, undefined, async () => new Response('busy', { status: 503 }));
    await expect(audio.transcribe(new Uint8Array([1]), 'audio/ogg')).rejects.toThrow('HTTP 503');
  });
});
