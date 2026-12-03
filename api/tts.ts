import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

const ALLOWED_LANGS = new Set(['bn', 'hi', 'en']);

type JsonReq = IncomingMessage & { body?: unknown };

async function parseJsonBody(req: JsonReq): Promise<Record<string, unknown>> {
  try {
    if (req.body && typeof req.body === 'object') {
      return req.body as Record<string, unknown>;
    }
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
    if (req.readableEnded) {
      return {};
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks).toString('utf-8').trim();
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  if (res.writableEnded) return;
  if (!res.headersSent) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
  }
  res.end(JSON.stringify(payload));
}

function getCleanApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
}

export default async function handler(req: JsonReq, res: ServerResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method === 'HEAD') {
    res.statusCode = 200;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await parseJsonBody(req);
    const { text, language = 'bn' } = body;

    if (typeof text !== 'string' || text.trim().length === 0) {
      sendJson(res, 200, { audioBase64: null, fallback: 'browser-tts', reason: 'empty-text' });
      return;
    }

    const apiKey = getCleanApiKey();
    if (!apiKey) {
      sendJson(res, 200, { audioBase64: null, fallback: 'browser-tts', reason: 'no-api-key' });
      return;
    }

    const trimmedText = text.trim().slice(0, 1800);
    const safeLang = typeof language === 'string' && ALLOWED_LANGS.has(language) ? language : 'bn';
    const styleHint =
      safeLang === 'bn'
        ? 'Warm, clear, reassuring Bengali agricultural advisor speaking calmly to a farmer'
        : safeLang === 'hi'
        ? 'Warm, clear, reassuring Hindi agricultural advisor speaking calmly to a farmer'
        : 'Warm, clear, reassuring agricultural advisor speaking calmly to a farmer';

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const ttsAttempts = [
      { model: 'gemini-3.8-flash-lite-tts', useSpeechMetadata: true, timeoutMs: 12000 },
      { model: 'gemini-3.8-flash-tts', useSpeechMetadata: true, timeoutMs: 12000 },
    ];

    let response;
    let lastErr: unknown;
    for (let idx = 0; idx < ttsAttempts.length; idx += 1) {
      const attempt = ttsAttempts[idx];
      let timerId: ReturnType<typeof setTimeout> | undefined;
      try {
        response = await Promise.race([
          ai.models.generateContent({
            model: attempt.model,
            contents: [
              {
                role: 'user',
                parts: [
                  attempt.useSpeechMetadata
                    ? {
                        text: trimmedText,
                        speechMetadata: { style: styleHint },
                      }
                    : {
                        text: `${styleHint}: ${trimmedText}`,
                      },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
          new Promise<never>((_, reject) => {
            timerId = setTimeout(
              () => reject(new Error('503_TIMEOUT: TTS request timed out.')),
              attempt.timeoutMs
            );
          }),
        ]);
        break;
      } catch (err) {
        lastErr = err;
      } finally {
        if (timerId !== undefined) {
          clearTimeout(timerId);
        }
      }
    }

    const base64Audio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      sendJson(res, 200, {
        audioBase64: null,
        fallback: 'browser-tts',
        reason: lastErr instanceof Error ? lastErr.message : 'no-audio-data',
      });
      return;
    }

    sendJson(res, 200, {
      audioBase64: base64Audio,
      mimeType: response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType || 'audio/wav',
    });
  } catch (err: unknown) {
    sendJson(res, 200, {
      audioBase64: null,
      fallback: 'browser-tts',
      reason: err instanceof Error ? err.message : 'tts-fallback',
    });
  }
}
