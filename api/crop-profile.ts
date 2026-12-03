import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ALLOWED_LANGS = new Set(['bn', 'hi', 'en']);
const ALLOWED_ICONS = new Set([
  'sprout',
  'droplets',
  'sun',
  'leaf',
  'bug',
  'shield',
  'spray',
  'alert',
  'check',
  'clock',
  'thermometer',
  'wind',
  'flask',
  'eye',
  'calendar',
]);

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
      ? 'সার্ভারের দৈনিক এআই কোটা সীমায় পৌঁছেছে। Settings > Secrets থেকে API Key পরীক্ষা করুন অথবা কিছুক্ষণ পর আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'एआई सेवा की सीमा पूरी हो गई है। कृपया Settings > Secrets में API कुंजी जांचें या थोड़ी देर बाद प्रयास करें।'
      : 'AI request quota reached. Please check your API key in Settings > Secrets or try again shortly.';
  }
  if (
    raw.includes('403') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid')
  ) {
    return lang === 'bn'
      ? 'API Key সঠিক নয় বা অনুমতি নেই। অনুগ্রহ করে Settings > Secrets প্যানেল পরীক্ষা করুন।'
      : lang === 'hi'
      ? 'API कुंजी अमान्य है। कृपया Settings > Secrets पैनल जांचें।'
      : 'API key permission issue. Please check Settings > Secrets.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand') || raw.includes('503_TIMEOUT')) {
    return lang === 'bn'
      ? 'এই মুহূর্তে সার্ভারে চাপ বেশি আছে। অনুগ্রহ করে ১০-১৫ সেকেন্ড পর আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'अभी सर्वर पर अधिक ट्रैफ़िक है। कृपया 10-15 सेकंड बाद फिर प्रयास करें।'
      : 'Service is temporarily busy due to high demand. Please retry in 10–15 seconds.';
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
  throw new Error('Could not parse structured crop profile output.');
}

function normalizeBullets(
  raw: unknown,
  fallbackIcon: 'sprout' | 'bug'
): Array<{ iconKey: string; visualCue: string; text: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const iconRaw = String(obj.iconKey || '').trim().toLowerCase();
      const iconKey = ALLOWED_ICONS.has(iconRaw) ? iconRaw : fallbackIcon;
      const visualCue = String(obj.visualCue || '').trim().slice(0, 80);
      const text = String(obj.text || '').trim().slice(0, 260);
      return { iconKey, visualCue, text };
    })
    .filter((entry) => entry.text.length > 0)
    .slice(0, 5);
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
      cropId = '',
      cropName = '',
      variety = '',
      seasonLabel = '',
      soilAndPh = '',
      spacingAndSeedRate = '',
      language = 'bn',
      weatherContext = null,
    } = body;

    safeLang = typeof language === 'string' && ALLOWED_LANGS.has(language) ? language : 'bn';
    const safeCropId = typeof cropId === 'string' ? cropId.trim().slice(0, 60) : 'custom-crop';
    const safeCropName = typeof cropName === 'string' ? cropName.trim().slice(0, 80) : '';
    const safeVariety = typeof variety === 'string' ? variety.trim().slice(0, 120) : '';
    const safeSeason = typeof seasonLabel === 'string' ? seasonLabel.trim().slice(0, 80) : '';
    const safeSoil = typeof soilAndPh === 'string' ? soilAndPh.trim().slice(0, 120) : '';
    const safeSpacing = typeof spacingAndSeedRate === 'string' ? spacingAndSeedRate.trim().slice(0, 140) : '';

    if (!safeCropName) {
      sendJson(res, 400, { error: 'cropName is required.' });
      return;
    }

    const wCtx =
      weatherContext && typeof weatherContext === 'object'
        ? (weatherContext as Record<string, unknown>)
        : null;
    const weatherSummary = wCtx
      ? [
          typeof wCtx.districtName === 'string' ? `জেলা: ${wCtx.districtName}` : '',
          typeof wCtx.temperature === 'number' ? `তাপমাত্রা: ${wCtx.temperature}°C` : '',
          typeof wCtx.humidity === 'number' ? `আর্দ্রতা: ${wCtx.humidity}%` : '',
          typeof wCtx.precipitation === 'number' ? `বৃষ্টি: ${wCtx.precipitation}mm` : '',
        ]
          .filter(Boolean)
          .join(', ')
      : '';

    const languageLabel =
      safeLang === 'bn'
        ? 'সহজ ও প্রাঞ্জল স্থানীয় বাংলা ভাষায় (বাংলাদেশের গ্রামীণ কৃষকদের বোঝার মতো)'
        : safeLang === 'hi'
        ? 'सरल स्थानीय हिन्दी भाषा में (किसानों के लिए आसान व व्यावहारिक शब्दों में)'
        : 'Simple, warm local smallholder-friendly English';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `তুমি বাংলাদেশের কৃষকদের জন্য তৈরি 'কৃষি মিত্র' অ্যাপের একজন কৃষি বিশেষজ্ঞ।
প্রতিটি ফসলের জন্য আলাদা প্রোফাইল তৈরি করো। সেখানে 'ফসলের পরিচর্যা' এবং 'রোগবালাইয়ের শনাক্তকরণ ও প্রতিকার'—এই দুইটি বিভাগ স্পষ্টভাবে রাখো।
জটিল বা কঠিন পরিভাষা পরিহার করে ছোট ছোট অনুচ্ছেদে (সর্বোচ্চ ২–৩ বাক্য) ও সংক্ষিপ্ত বুলেট পয়েন্টে তথ্য দাও।
প্রতিটি বিভাগের শিরোনাম ও প্রতিটি পরামর্শ পয়েন্টের পাশে জনপ্রিয় Lucide React (lucide-react) আইকন লাইব্রেরির উপযুক্ত আইকন কী (iconKey) ও স্পষ্ট দৃশ্যমান নির্দেশনার (visualCue) উল্লেখ করো যাতে কৃষক সহজেই বুঝতে পারেন।
কোনোরূপ বাজারদরের তথ্য, বিক্রয়মূল্য বা কেনাবেচার দাম ছাড়া সম্পূর্ণ তথ্য ${languageLabel} সহজ ও আকর্ষণীয় করে উপস্থাপন করো।
Valid iconKey options mapped to lucide-react icons strictly from: "sprout" (Sprout), "droplets" (Droplets), "sun" (Sun), "leaf" (Leaf), "bug" (Bug), "shield" (ShieldCheck), "spray" (SprayCan), "alert" (AlertTriangle), "check" (CheckCircle2), "clock" (Clock), "thermometer" (Thermometer), "wind" (Wind), "flask" (FlaskConical), "eye" (Eye), "calendar" (CalendarDays).
Respond strictly in valid JSON following the schema.`;

    const promptText = `এই ফসলের জন্য আলাদা কৃষি বিশেষজ্ঞ প্রোফাইল তৈরি করো:
- ফসলের নাম: ${safeCropName}
${safeVariety ? `- জাত: ${safeVariety}` : ''}
${safeSeason ? `- মৌসুম: ${safeSeason}` : ''}
${safeSoil ? `- মাটি ও পিএইচ: ${safeSoil}` : ''}
${safeSpacing ? `- রোপণ দূরত্ব ও বীজ হার: ${safeSpacing}` : ''}
${weatherSummary ? `- এলাকার আবহাওয়া: ${weatherSummary}` : ''}

নির্দেশনা:
1. localIntroParagraph: ফসলটি সম্পর্কে ১–২টি ছোট সহজ বাক্যে স্থানীয় ভাষায় পরিচিতি।
2. careSectionTitle: '${safeLang === 'bn' ? 'ফসলের পরিচর্যা' : safeLang === 'hi' ? 'फसल की देखभाल' : 'Crop Care'}'
3. careSummary: পরিচর্যার মূল কথা ১–২টি ছোট বাক্যে।
4. careBullets: ৪টি ছোট ও কাজের বুলেট পয়েন্ট; প্রতিটিতে iconKey (যেমন sprout, droplets, sun, leaf, clock, check), দৃশ্যমান নির্দেশনা (visualCue — যেমন "মাটির জো অবস্থা দেখুন" বা "পাতায় সবুজ ভাব পরীক্ষা করুন"), এবং সহজ পরামর্শ।
5. diseaseSectionTitle: '${safeLang === 'bn' ? 'রোগবালাইয়ের শনাক্তকরণ ও প্রতিকার' : safeLang === 'hi' ? 'रोग एवं कीट पहचान व उपचार' : 'Disease Identification & Remedy'}'
6. diseaseSummary: রোগবালাই ও পোকা চেনার মূল কথা ১–২টি ছোট বাক্যে।
7. diseaseBullets: ৪টি ছোট বুলেট পয়েন্ট; প্রতিটিতে iconKey (যেমন bug, alert, shield, spray, leaf), দৃশ্যমান নির্দেশনা (visualCue — যে দাগ/পোকা চোখে দেখা যায়), এবং সহজ ঘরোয়া/অনুমোদিত প্রতিকার ও পরিমাপ।
8. audioSummary: কৃষক শুনে বুঝতে পারেন এমন ২–৩ বাক্যের সহজ অডিও সারসংক্ষেপ।
9. কঠোরভাবে লক্ষ্য রাখবে: কোনোরূপ বাজারদর, দাম, টাকা বা বিক্রির তথ্য থাকবে না।`;

    const cropProfileSchema = {
      type: Type.OBJECT,
      properties: {
        cropName: { type: Type.STRING },
        localIntroParagraph: { type: Type.STRING },
        careSectionTitle: { type: Type.STRING },
        careSummary: { type: Type.STRING },
        careBullets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              iconKey: { type: Type.STRING },
              visualCue: { type: Type.STRING },
              text: { type: Type.STRING },
            },
            required: ['iconKey', 'visualCue', 'text'],
          },
        },
        diseaseSectionTitle: { type: Type.STRING },
        diseaseSummary: { type: Type.STRING },
        diseaseBullets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              iconKey: { type: Type.STRING },
              visualCue: { type: Type.STRING },
              text: { type: Type.STRING },
            },
            required: ['iconKey', 'visualCue', 'text'],
          },
        },
        audioSummary: { type: Type.STRING },
      },
      required: [
        'cropName',
        'localIntroParagraph',
        'careSectionTitle',
        'careSummary',
        'careBullets',
        'diseaseSectionTitle',
        'diseaseSummary',
        'diseaseBullets',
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
              responseSchema: cropProfileSchema,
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
          msg.includes('Could not parse structured crop profile output');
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
      throw lastErr ?? new Error('Failed to generate crop profile.');
    }
    const defaultCareTitle =
      safeLang === 'bn' ? 'ফসলের পরিচর্যা' : safeLang === 'hi' ? 'फसल की देखभाल' : 'Crop Care';
    const defaultDiseaseTitle =
      safeLang === 'bn'
        ? 'রোগবালাইয়ের শনাক্তকরণ ও প্রতিকার'
        : safeLang === 'hi'
        ? 'रोग एवं कीट पहचान व उपचार'
        : 'Disease Identification & Remedy';

    sendJson(res, 200, {
      cropId: safeCropId,
      cropName: String(parsed.cropName || safeCropName),
      localIntroParagraph: String(parsed.localIntroParagraph || '').trim(),
      careSectionTitle: String(parsed.careSectionTitle || defaultCareTitle).trim(),
      careSummary: String(parsed.careSummary || '').trim(),
      careBullets: normalizeBullets(parsed.careBullets, 'sprout'),
      diseaseSectionTitle: String(parsed.diseaseSectionTitle || defaultDiseaseTitle).trim(),
      diseaseSummary: String(parsed.diseaseSummary || '').trim(),
      diseaseBullets: normalizeBullets(parsed.diseaseBullets, 'bug'),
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
