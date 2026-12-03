import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ALLOWED_LANGS = new Set(['bn', 'hi', 'en']);
const ALLOWED_STATUSES = new Set(['safe', 'caution', 'delay']);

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

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429')
  );
}

function isModelFallbackError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('400') ||
    msg.includes('not_found') ||
    msg.includes('not found') ||
    msg.includes('not supported') ||
    msg.includes('unsupported') ||
    msg.includes('invalid_argument') ||
    msg.includes('invalid argument') ||
    msg.includes('does not exist') ||
    msg.includes('thinking')
  );
}

function formatFriendlyGeminiError(err: unknown, lang: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (raw.includes('GEMINI_API_KEY')) {
    return lang === 'bn'
      ? 'সার্ভারে Gemini API কী সেট করা নেই (Settings > Secrets)।'
      : lang === 'hi'
      ? 'सर्वर में Gemini API कुंजी सेट नहीं है (Settings > Secrets)।'
      : 'Gemini API key is not configured in Settings > Secrets.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return lang === 'bn'
      ? 'সার্ভারের দৈনিক এআই কোটা সীমায় পৌঁছেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'एआई सेवा की सीमा पूरी हो गई है। कृपया थोड़ी देर बाद प्रयास करें।'
      : 'AI request quota reached. Please try again shortly.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand') || raw.includes('503_TIMEOUT')) {
    return lang === 'bn'
      ? 'এই মুহূর্তে সার্ভারে চাপ বেশি আছে। অনুগ্রহ করে ১০–১৫ সেকেন্ড পর আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'अभी सर्वर व्यस्त है। कृपया 10-15 सेकंड बाद प्रयास करें।'
      : 'Service is temporarily busy. Please retry in 10–15 seconds.';
  }
  return raw;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return trimmed;
}

function safeParseJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = stripJsonFences(rawText);
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        const parsed = JSON.parse(objMatch[0]);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        // Fall through to structured error so fallback model retries
      }
    }
  }
  throw new Error('Could not parse structured fertilizer plan output.');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

  let safeLang = 'bn';
  try {
    const apiKey = getCleanApiKey();
    if (!apiKey) {
      sendJson(res, 500, { error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const body = await parseJsonBody(req);
    const {
      cropId = 'cal-boro-rice',
      cropName = '',
      landArea = 1,
      landUnit = 'bigha',
      elapsedDays = 0,
      language = 'bn',
      weatherContext = null,
      agroZoneName = '',
      calculatedScheduleSummary = '',
    } = body;

    safeLang = typeof language === 'string' && ALLOWED_LANGS.has(language) ? language : 'bn';
    const safeCropId = typeof cropId === 'string' ? cropId.trim().slice(0, 60) : 'cal-boro-rice';
    const safeCropName = typeof cropName === 'string' ? cropName.trim().slice(0, 80) : '';
    const safeZone = typeof agroZoneName === 'string' ? agroZoneName.trim().slice(0, 100) : '';
    const safeSummary =
      typeof calculatedScheduleSummary === 'string' ? calculatedScheduleSummary.trim().slice(0, 800) : '';

    if (!safeCropName) {
      sendJson(res, 400, { error: 'cropName is required.' });
      return;
    }

    const wCtx =
      weatherContext && typeof weatherContext === 'object'
        ? (weatherContext as Record<string, unknown>)
        : null;
    const districtName = typeof wCtx?.districtName === 'string' ? wCtx.districtName.trim() : 'বাংলাদেশ';
    const weatherLines = wCtx
      ? [
          `জেলা: ${districtName}`,
          typeof wCtx.lat === 'number' && typeof wCtx.lon === 'number'
            ? `GPS: ${wCtx.lat.toFixed(3)}, ${wCtx.lon.toFixed(3)}`
            : '',
          typeof wCtx.temperature === 'number' ? `তাপমাত্রা: ${wCtx.temperature}°C` : '',
          typeof wCtx.humidity === 'number' ? `আর্দ্রতা: ${wCtx.humidity}%` : '',
          typeof wCtx.windSpeed === 'number' ? `বাতাস: ${wCtx.windSpeed} km/h` : '',
          typeof wCtx.precipitation === 'number' ? `বর্তমান বৃষ্টি: ${wCtx.precipitation} mm` : '',
          typeof wCtx.rain48hMm === 'number' ? `আগামী ৪৮ঘণ্টায় বৃষ্টি: ${wCtx.rain48hMm} mm` : '',
          typeof wCtx.maxRainProb === 'number' ? `বৃষ্টির সম্ভাবনা: ${wCtx.maxRainProb}%` : '',
        ]
          .filter(Boolean)
          .join(' | ')
      : districtName;

    const languageLabel =
      safeLang === 'bn'
        ? 'সহজ, প্রাণবন্ত স্থানীয় বাংলা ভাষায় (বাংলাদেশের গ্রামীণ কৃষকদের বোঝার মতো)'
        : safeLang === 'hi'
        ? 'सरल स्थानीय हिन्दी भाषा में'
        : 'Simple, practical smallholder English';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `তুমি বাংলাদেশের কৃষকদের জন্য তৈরি 'কৃষি মিত্র' অ্যাপের একজন কৃষি বিশেষজ্ঞ।
ডিভাইসের জিপিএস অবস্থান, এলাকার মাটি এবং বর্তমান ও আগামী ৪৮ ঘণ্টার স্থানীয় আবহাওয়া অনুযায়ী প্রতিটি ফসলের জন্য জৈব ও রাসায়নিক সার প্রয়োগের নিখুঁত সময় ও সতর্কতা পরামর্শ দাও।
জটিল তথ্য পরিহার করে ছোট ছোট ২–৩ বাক্যের সহজ অনুচ্ছেদে ও স্পষ্ট কর্মনির্দেশনায় লেখো।
কোনোরূপ বাজারদরের তথ্য, সারের দাম বা টাকা-পয়সার হিসাব দেবে না।
সব তথ্য ${languageLabel} উপস্থাপন করো এবং JSON স্কিমা অনুসরণ করো।`;

    const promptText = `ফসল ও জিপিএস-আবহাওয়া তথ্য:
- ফসল: ${safeCropName} (রোপণ/বপনের পর ${Number(elapsedDays) || 0} দিন)
- জমির পরিমাণ: ${landArea} ${landUnit}
- কৃষি পরিবেশ অঞ্চল: ${safeZone || 'বাংলাদেশ সমভূমি'}
- জিপিএস ও স্থানীয় আবহাওয়া: ${weatherLines}
${safeSummary ? `- নির্ধারিত BARC সারের হিসাব: ${safeSummary}` : ''}

নির্দেশনা:
1. weatherReadiness: অবশ্যই "safe", "caution" অথবা "delay" এর একটি হবে (বৃষ্টি বেশি থাকলে "delay", প্রখর রোদ/উচ্চ আর্দ্রতা/ঝোড়ো বাতাসে "caution", অনুকূল হলে "safe")।
2. readinessHeadline: ১ লাইনে আজকের সার প্রয়োগের চূড়ান্ত সিদ্ধান্ত।
3. weatherAdjustmentAdvice: বর্তমান তাপমাত্রা, আর্দ্রতা, বাতাস ও বৃষ্টি অনুযায়ী সার কখন ও কীভাবে দেবেন বা পেছাবেন তা ২টি সহজ বাক্যে।
4. organicTip: জৈব সার (পচা গোবর / কেঁচো সার / খৈল) মাটির জো অবস্থায় মিশিয়ে দেওয়ার নির্দিষ্ট পরামর্শ।
5. chemicalTip: ইউরিয়া, টিএসপি/ডিএপি, পটাশ, জিপসাম বা বোরন প্রয়োগের সময় ও কিস্তির কৌশল (যাতে অপচয় না হয়)।
6. regionalSoilTip: এই জিপিএস অঞ্চলের মাটির ধরন অনুযায়ী ১–২ বাক্যের বিশেষ সার পরামর্শ।
7. audioSummary: কৃষক শুনে সহজে বুঝতে পারেন এমন ২–৩ বাক্যের অডিও সারসংক্ষেপ।`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        weatherReadiness: { type: Type.STRING },
        readinessHeadline: { type: Type.STRING },
        weatherAdjustmentAdvice: { type: Type.STRING },
        organicTip: { type: Type.STRING },
        chemicalTip: { type: Type.STRING },
        regionalSoilTip: { type: Type.STRING },
        audioSummary: { type: Type.STRING },
      },
      required: [
        'weatherReadiness',
        'readinessHeadline',
        'weatherAdjustmentAdvice',
        'organicTip',
        'chemicalTip',
        'regionalSoilTip',
        'audioSummary',
      ],
    };

    const attempts: { model: string; level: ThinkingLevel; timeoutMs: number; delayAfterMs: number }[] = [
      { model: 'gemini-4-hydrogen', level: ThinkingLevel.LOW, timeoutMs: 16000, delayAfterMs: 250 },
      { model: 'gemini-3.1-flash-lite', level: ThinkingLevel.MINIMAL, timeoutMs: 12000, delayAfterMs: 0 },
    ];

    let parsed: Record<string, unknown> | null = null;
    let lastErr: unknown;

    for (let idx = 0; idx < attempts.length; idx += 1) {
      const attempt = attempts[idx];
      let timerId: ReturnType<typeof setTimeout> | undefined;
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model: attempt.model,
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: attempt.level },
              responseMimeType: 'application/json',
              responseSchema: schema,
            },
          }),
          new Promise<never>((_, reject) => {
            timerId = setTimeout(
              () => reject(new Error('503_TIMEOUT: Model response timed out.')),
              attempt.timeoutMs
            );
          }),
        ]);
        parsed = safeParseJsonObject(response.text ?? '{}');
        break;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : '';
        const retryable =
          isTransientCapacityError(err) ||
          isModelFallbackError(err) ||
          msg.includes('503_TIMEOUT') ||
          msg.includes('Could not parse structured fertilizer plan output');
        if (!retryable || idx === attempts.length - 1) {
          throw err;
        }
        await sleep(attempt.delayAfterMs);
      } finally {
        if (timerId !== undefined) {
          clearTimeout(timerId);
        }
      }
    }

    if (!parsed) {
      throw lastErr ?? new Error('Failed to generate fertilizer plan.');
    }
    const readinessRaw = String(parsed.weatherReadiness || '').trim().toLowerCase();
    const weatherReadiness = ALLOWED_STATUSES.has(readinessRaw) ? readinessRaw : 'caution';

    sendJson(res, 200, {
      cropId: safeCropId,
      districtName,
      weatherReadiness,
      readinessHeadline: String(parsed.readinessHeadline || '').trim(),
      weatherAdjustmentAdvice: String(parsed.weatherAdjustmentAdvice || '').trim(),
      organicTip: String(parsed.organicTip || '').trim(),
      chemicalTip: String(parsed.chemicalTip || '').trim(),
      regionalSoilTip: String(parsed.regionalSoilTip || '').trim(),
      audioSummary: String(parsed.audioSummary || '').trim(),
      generatedAt: new Date().toISOString(),
      language: safeLang,
      source: 'ai',
    });
  } catch (err: unknown) {
    const message = formatFriendlyGeminiError(err, safeLang);
    const rawMsg = err instanceof Error ? err.message : '';
    const statusCode =
      rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : isTransientCapacityError(err)
        ? 503
        : 500;
    sendJson(res, statusCode, { error: message });
  }
}
