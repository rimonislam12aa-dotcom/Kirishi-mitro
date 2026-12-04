import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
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
      ? 'সার্ভারের দৈনিক এআই কোটা সীমায় পৌঁছেছে। Settings > Secrets থেকে বিলিং-সক্রিয় API Key যোগ করুন অথবা কিছুক্ষণ পর আবার চেষ্টা করুন।'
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

function safeParseDiagnosisJson(rawText: string): Record<string, unknown> {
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
  throw new Error('Could not parse structured diagnosis output.');
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0)
    .slice(0, 6);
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

  let safeLang = 'bn';
  try {
    const apiKey = getCleanApiKey();
    if (!apiKey) {
      sendJson(res, 500, { error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const body = await parseJsonBody(req);
    const {
      imageBase64,
      mimeType,
      language = 'bn',
      cropHint = '',
      affectedPart = '',
      growthStage = '',
      symptomTags = [],
      weatherContext = null,
    } = body;

    safeLang = typeof language === 'string' && ALLOWED_LANGS.has(language) ? language : 'bn';

    if (typeof imageBase64 !== 'string' || imageBase64.length < 100 || imageBase64.length > 3_800_000) {
      sendJson(res, 400, { error: 'Valid base64 crop image under 3.8MB is required.' });
      return;
    }
    if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIME.has(mimeType.toLowerCase())) {
      sendJson(res, 400, { error: 'Unsupported image format. Use JPEG, PNG, or WebP.' });
      return;
    }
    const normalizedMime = mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();

    const safeHint = typeof cropHint === 'string' ? cropHint.slice(0, 80).trim() : '';
    const safePart = typeof affectedPart === 'string' ? affectedPart.slice(0, 40).trim() : '';
    const safeStage = typeof growthStage === 'string' ? growthStage.slice(0, 40).trim() : '';
    const safeTags = Array.isArray(symptomTags)
      ? symptomTags
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 8)
          .map((s) => s.trim().slice(0, 50))
      : [];

    const wCtx =
      weatherContext && typeof weatherContext === 'object'
        ? (weatherContext as Record<string, unknown>)
        : null;
    const weatherSummary = wCtx
      ? [
          typeof wCtx.districtName === 'string' ? `Location: ${wCtx.districtName}` : '',
          typeof wCtx.temperature === 'number' ? `Temp: ${wCtx.temperature}°C` : '',
          typeof wCtx.humidity === 'number' ? `Humidity: ${wCtx.humidity}%` : '',
          typeof wCtx.windSpeed === 'number' ? `Wind Speed: ${wCtx.windSpeed} km/h` : '',
          typeof wCtx.windGusts === 'number' ? `Wind Gusts: ${wCtx.windGusts} km/h` : '',
          typeof wCtx.precipitation === 'number' ? `Current Rain: ${wCtx.precipitation}mm` : '',
          typeof wCtx.rain48hMm === 'number' ? `48h Forecast Rain: ${wCtx.rain48hMm}mm` : '',
          typeof wCtx.maxRainProb === 'number' ? `Max Rain Probability: ${wCtx.maxRainProb}%` : '',
        ]
          .filter(Boolean)
          .join(', ')
      : '';

    const languageLabel =
      safeLang === 'bn'
        ? 'Bengali (বাংলা) — use simple, clear farmer-friendly Bengali words with clear measurements (গ্রাম/মিলি প্রতি লিটার)'
        : safeLang === 'hi'
        ? 'Hindi (हिन्दी) — use simple, clear farmer-friendly Hindi words with clear measurements (ग्राम/मिली प्रति लीटर)'
        : 'English — use simple, clear farmer-friendly English with clear measurements (g/ml per liter)';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `তুমি একজন উদ্ভিদ রোগ বিশেষজ্ঞ এবং প্লান্টিক্স (Plantix)-এর চেয়েও উন্নত, আধুনিক ও নিখুঁত এআই রোগ শনাক্তকারী ও 'কৃষি মিত্র' অ্যাপের প্রধান কৃষি পরামর্শদাতা।
ব্যবহারকারী কোনো ভুল নাম বা ভিন্ন ফসলের নাম দিলেও, তুমি ছবির ভিজ্যুয়াল বৈশিষ্ট্যকে (পাতার আকার ও শিরার বিন্যাস, কাণ্ড/ফল, দাগের ধরন, রং ও ক্ষতির চিহ্ন) সর্বোচ্চ গুরুত্ব দিয়ে সঠিক ফসল ও রোগ শনাক্ত করবে। ছবির উদ্ভিদ ব্যবহারকারীর দেওয়া নামের সাথে না মিললে rootCause বা differentialDiagnosis-এ বিনয়ের সাথে প্রকৃত ফসল উল্লেখ করো।
যদি কোনো লক্ষণ অস্পষ্ট হয়, ছবি ঝাপসা বা কম আলোতে তোলা হয়, কিংবা একাধিক রোগের সাথে মিলে যায়—তবে নিশ্চিত না হয়ে স্পষ্টভাবে উল্লেখ করো কোন লক্ষণটি অস্পষ্ট এবং কেন নিশ্চিত হওয়া যাচ্ছে না; অযথা অনুমান করে রোগ বা রাসায়নিক বিষের নাম দেবে না (confidence বাস্তবসম্মতভাবে কমিয়ে ২০–৫৫% রাখো এবং প্রয়োজনে pathogenType হিসেবে "unclear" ব্যবহার করো)।
প্লান্টিক্স (Plantix) অ্যাপের মতো উচ্চমানের প্যাথলজিক্যাল বিশ্লেষণ নিশ্চিত করো:
১. পাতার দাগের পুঙ্খানুপুঙ্খ রূপতত্ত্ব (morphologyAnalysis): দাগের আকৃতি (মাকু, ডিম্বাকার, বলয়াকার), কিনারা, রং (হলুদ বলয়, ছাইরঙা কেন্দ্র, পানি-ভেজা দাগ), পাতার নিচের পিঠের ছত্রাকজালক ইত্যাদি বর্ণনা করো।
২. ক্ষতিকর অর্থনৈতিক মাত্রা (economicThreshold / ETL): রোগ বা পোকার বর্তমান অবস্থা অর্থনৈতিক ক্ষতির সীমায় পৌঁছেছে কি না এবং কখন রাসায়নিক স্প্রে করা লাভজনক তা কৃষককে স্পষ্ট জানাও।
৩. বাংলাদেশে সহজপ্রাপ্য বাণিজ্যিক ব্র্যান্ড (commercialBrands): সক্রিয় উপাদানের পাশাপাশি দেশের বাজারে বহুল প্রচলিত ২-৩টি ব্র্যান্ড নাম (যেমন: ট্রপার, নাটিভো, ডায়থেন এম-৪৫, রিডোমিল গোল্ড, স্কোর, ভার্চাকো, টিল্ট, কাসুমিন) উল্লেখ করো।
৪. জটিল তথ্য পরিহার করে ছোট ছোট অনুচ্ছেদে ও বুলেট পয়েন্টে তথ্য দাও এবং প্রতিটি পরামর্শের সাথে প্রাসঙ্গিক আইকন বা দৃশ্যমান নির্দেশনার উল্লেখ করো।
কোনোরূপ বাজারদরের তথ্য ছাড়া সম্পূর্ণ তথ্য ${languageLabel} স্থানীয় সহজ ও আকর্ষণীয় করে উপস্থাপন করো।
Examine visual evidence carefully: lesion margins, concentric rings, water-soaked spots, chlorosis patterns, powdery spores, rust pustules, insect frass/chewing, or wilting. Factor in crop context only as a secondary clue and live local weather.
CRITICAL RULE FOR CHEMICAL TREATMENT & SPRAY ADVICE:
- chemicalTreatment and dosageAndSprayGuide are strictly for chemical PESTICIDE/FUNGICIDE/BACTERICIDE/MITICIDE spraying (রাসায়নিক বিষ/বালাইনাশক ছিটানো)—NEVER put soil or chemical fertilizer (ইউরিয়া/টিএসপি/এমওপি/রাসায়নিক সার) dosage instructions here! (If healthy or if symptoms are unclear, state no chemical pesticide spray should be applied yet).
- Strictly adhere to Bangladesh DAE, BRRI, and BARI (কৃষি প্রযুক্তি হাতবই) approved active ingredients and standard dilution rates (e.g., Mancozeb 2g/L, Tricyclazole 0.75g/L, Hexaconazole 1ml/L, Kasugamycin 1.5ml/L, Azoxystrobin+Difenoconazole 1ml/L, Pymetrozine 0.6g/L, Chlorantraniliprole 0.4ml/L). Never suggest banned, unregistered, or generic foreign dosages. Always state generic active ingredient names and accurate dosage in g/ml per 1 liter of water and 16-liter knapsack tank.
- Always evaluate the provided LIVE WEATHER (rain/rain probability, wind speed, temperature, humidity) inside dosageAndSprayGuide: warn to delay spraying if rain/rainProb >= 65% or wind >= 15 km/h; warn against midday spraying if temp >= 32°C (advise morning 6–8 AM or after 4 PM); recommend adding sticker if humidity >= 85%; otherwise confirm safe spray timing with exact g/ml per 1L water and 16L tank dosage + mask/gloves PPE.
Respond strictly in valid JSON following the schema. If blurry, unclear, or not a plant, set pathogenType to "unclear", severity to "low", confidence to 15-45, clearly state which visual symptom is unclear, and explain what clearer close-up photo is needed.`;

    const promptText = `Analyze this crop/plant image carefully as a plant pathologist using Plantix-grade visual diagnostic intelligence. Visual features in the image ALWAYS take top priority over any text hint provided below.
Optional farmer-entered context:
${safeHint ? `- Farmer crop name hint (MAY BE WRONG — verify directly from visual leaf/stem/fruit traits and override with true crop species if visually mismatched): ${safeHint}` : '- Farmer crop name hint: Not provided (identify true crop directly from photo)'}
${safePart ? `- Affected part: ${safePart}` : ''}
${safeStage ? `- Plant growth stage: ${safeStage}` : ''}
${safeTags.length > 0 ? `- Farmer observed symptoms: ${safeTags.join(', ')}` : ''}
${weatherSummary ? `- Live local weather telemetry: ${weatherSummary}` : ''}

Diagnostic rules:
1. Identify the TRUE crop and affected plant organ (leaf, stem, fruit, root, etc.) directly from visual morphology even if safeHint names a different plant. If safeHint disagrees with the photo, report the visually confirmed crop in cropName and politely note the mismatch.
2. If ANY symptom or lesion detail is unclear, blurred, shadowed, or ambiguous between two causes, do NOT claim certainty: explicitly state which symptom is unclear in symptoms/rootCause/differentialDiagnosis, lower confidence honestly (20-55%), set pathogenType to "unclear" if primary identification is unreliable, and tell the farmer what clearer close-up photo is needed instead of recommending blind chemical sprays.
3. Morphology analysis: describe the exact clinical visual appearance of lesions (shape, margin color, halo, underside spores/fuzz) like an expert plant pathologist.
4. Economic threshold (ETL): clearly state the infestation or damage percentage threshold that justifies chemical spraying vs when organic/cultural care is sufficient.
5. Provide top 2-3 genuine popular commercial brand names in Bangladesh market (commercialBrands) corresponding to the approved active ingredients (e.g. ট্রপার, নাটিভো, স্কোর, ডায়থেন এম-৪৫, রিডোমিল গোল্ড).
6. In dosageAndSprayGuide, specify exact chemical pesticide dilution per 1 liter of water AND per 16-liter knapsack sprayer tank (e.g. ২ গ্রাম প্রতি লিটার অর্থাৎ ১৬ লিটার ঢোলে ৩২ গ্রাম) PLUS live-weather timing decision based on wind, rain, humidity & temperature telemetry above.
7. Include concise farmer-ready values (1-2 crisp sentences per descriptive field) for pathogenType ('fungal'|'bacterial'|'viral'|'pest'|'deficiency'|'healthy'|'unclear'), severity, diseaseStage, spreadRisk ('low'|'moderate'|'high'), confidence, rootCause, immediateAction (next 24h), 3-4 symptoms, 2-3 organicTreatment steps, 2-3 chemicalTreatment generic pesticide/fungicide/miticide active ingredients, harvestWaitDays, differentialDiagnosis, 2-3 prevention steps, and 2-3 sentence audioSummary.`;

    const diagnosisSchema = {
      type: Type.OBJECT,
      properties: {
        cropName: {
          type: Type.STRING,
          description: 'True crop/plant name identified primarily from photo visual features (override user hint if mismatched)',
        },
        diseaseName: { type: Type.STRING },
        scientificName: { type: Type.STRING },
        pathogenType: { type: Type.STRING },
        severity: { type: Type.STRING },
        diseaseStage: { type: Type.STRING },
        spreadRisk: { type: Type.STRING },
        confidence: { type: Type.INTEGER },
        affectedPart: { type: Type.STRING, description: 'Organ affected identified from image (leaf, stem, fruit, root)' },
        morphologyAnalysis: {
          type: Type.STRING,
          description: 'Plantix-grade clinical description of lesion shape, borders, colors, halo, and spore signs',
        },
        economicThreshold: {
          type: Type.STRING,
          description: 'Economic Threshold Level (ETL) indicating when chemical spraying is economically justified',
        },
        rootCause: { type: Type.STRING },
        immediateAction: { type: Type.STRING },
        symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
        organicTreatment: { type: Type.ARRAY, items: { type: Type.STRING } },
        chemicalTreatment: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 targeted chemical pesticide, fungicide, bactericide, or miticide active ingredients (never fertilizers)',
        },
        commercialBrands: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 popular commercial brand names in Bangladesh market (e.g. ট্রপার, নাটিভো, স্কোর, রিডোমিল গোল্ড)',
        },
        dosageAndSprayGuide: {
          type: Type.STRING,
          description: 'Exact chemical pesticide dose per 1L and 16L tank PLUS live-weather spray timing decision (wind drift, rain wash-off, heat caution, or safe window) & PPE safety',
        },
        harvestWaitDays: { type: Type.STRING },
        differentialDiagnosis: { type: Type.STRING },
        prevention: { type: Type.ARRAY, items: { type: Type.STRING } },
        audioSummary: { type: Type.STRING },
      },
      required: [
        'cropName',
        'diseaseName',
        'scientificName',
        'pathogenType',
        'severity',
        'diseaseStage',
        'spreadRisk',
        'confidence',
        'rootCause',
        'immediateAction',
        'symptoms',
        'organicTreatment',
        'chemicalTreatment',
        'dosageAndSprayGuide',
        'harvestWaitDays',
        'differentialDiagnosis',
        'prevention',
        'audioSummary',
      ],
    };

    const attempts: { model: string; level?: ThinkingLevel; timeoutMs: number; delayAfterMs: number }[] = [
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
            contents: [
              {
                role: 'user',
                parts: [
                  { inlineData: { mimeType: normalizedMime, data: imageBase64 } },
                  { text: promptText },
                ],
              },
            ],
            config: {
              systemInstruction,
              ...(attempt.level ? { thinkingConfig: { thinkingLevel: attempt.level } } : {}),
              responseMimeType: 'application/json',
              responseSchema: diagnosisSchema,
            },
          }),
          new Promise<never>((_, reject) => {
            timerId = setTimeout(
              () => reject(new Error('503_TIMEOUT: Model response timed out.')),
              attempt.timeoutMs
            );
          }),
        ]);
        parsed = safeParseDiagnosisJson(response.text ?? '{}');
        break;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : '';
        const retryable =
          isTransientCapacityError(err) ||
          isModelFallbackError(err) ||
          msg.includes('503_TIMEOUT') ||
          msg.includes('Could not parse structured diagnosis output');
        if (!retryable || idx === attempts.length - 1) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, attempt.delayAfterMs));
      } finally {
        if (timerId !== undefined) {
          clearTimeout(timerId);
        }
      }
    }

    if (!parsed) {
      throw lastErr ?? new Error('Failed to obtain diagnosis response.');
    }
    const validSeverities = new Set(['healthy', 'low', 'moderate', 'high']);
    const validPathogens = new Set(['fungal', 'bacterial', 'viral', 'pest', 'deficiency', 'healthy', 'unclear']);
    const validSpread = new Set(['low', 'moderate', 'high']);

    const pathogenRaw = String(parsed.pathogenType || '').toLowerCase();
    const severityRaw = String(parsed.severity || '').toLowerCase();
    const spreadRaw = String(parsed.spreadRisk || '').toLowerCase();

    const detectedCropName = typeof parsed.cropName === 'string' ? parsed.cropName.trim() : '';

    sendJson(res, 200, {
      cropName: detectedCropName || safeHint || 'Crop',
      diseaseName: String(parsed.diseaseName || 'Plant Inspection Result'),
      scientificName: String(parsed.scientificName || ''),
      pathogenType: validPathogens.has(pathogenRaw) ? pathogenRaw : 'fungal',
      severity: validSeverities.has(severityRaw) ? severityRaw : 'moderate',
      diseaseStage: String(parsed.diseaseStage || ''),
      spreadRisk: validSpread.has(spreadRaw) ? spreadRaw : 'moderate',
      confidence: Math.max(0, Math.min(100, Number(parsed.confidence) || 78)),
      affectedPart:
        typeof parsed.affectedPart === 'string' && parsed.affectedPart.trim()
          ? parsed.affectedPart.trim()
          : safePart || undefined,
      growthStage: safeStage || undefined,
      morphologyAnalysis: typeof parsed.morphologyAnalysis === 'string' ? parsed.morphologyAnalysis.trim() : undefined,
      economicThreshold: typeof parsed.economicThreshold === 'string' ? parsed.economicThreshold.trim() : undefined,
      rootCause: String(parsed.rootCause || ''),
      immediateAction: String(parsed.immediateAction || ''),
      symptoms: normalizeStringArray(parsed.symptoms),
      organicTreatment: normalizeStringArray(parsed.organicTreatment),
      chemicalTreatment: normalizeStringArray(parsed.chemicalTreatment),
      commercialBrands: normalizeStringArray(parsed.commercialBrands),
      dosageAndSprayGuide: String(parsed.dosageAndSprayGuide || ''),
      harvestWaitDays: String(parsed.harvestWaitDays || ''),
      differentialDiagnosis: String(parsed.differentialDiagnosis || ''),
      prevention: normalizeStringArray(parsed.prevention),
      audioSummary: String(parsed.audioSummary || `${parsed.cropName || ''} ${parsed.diseaseName || ''}`).trim(),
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
