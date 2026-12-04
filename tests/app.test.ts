import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import type { IncomingMessage, ServerResponse } from 'node:http';

import {
  buildOfflineFertilizerAiAdvice,
  CROP_FERTILIZER_CATALOG,
  detectBangladeshAgroZone,
  evaluateFertilizerWeatherDecision,
  getAreaBighaFactor,
} from '../src/catalog/cropFertilizerCatalog';
import { getRoutePath } from '../src/lib/appRouter';
import { computeFarmerGamification } from '../src/lib/gamification';
import { matchVoiceCommand } from '../src/lib/voiceCommands';
import healthHandler from '../api/health';
import visitorsHandler from '../api/visitors';
import visitorsHitHandler from '../api/visitors/hit';
import feedbackHandler from '../api/feedback';
import ttsHandler from '../api/tts';
import diagnoseHandler from '../api/diagnose';
import cropProfileHandler from '../api/crop-profile';
import fertilizerPlanHandler from '../api/fertilizer-plan';
import yieldPredictHandler from '../api/yield-predict';
import pestRadarHandler from '../api/pest-radar';

function createMockReq(
  method: string,
  body?: unknown,
  options?: { readableEnded?: boolean }
): IncomingMessage & { body?: unknown } {
  const emitter = new EventEmitter() as IncomingMessage & { body?: unknown; readableEnded: boolean };
  emitter.method = method;
  emitter.headers = { 'content-type': 'application/json' };
  emitter.readableEnded = options?.readableEnded ?? true;
  if (body !== undefined) {
    emitter.body = body;
  }
  return emitter;
}

function createMockRes(): {
  res: ServerResponse;
  getStatus: () => number;
  getBody: () => string;
  getHeaders: () => Record<string, string>;
} {
  let statusCode = 200;
  let rawBody = '';
  const headers: Record<string, string> = {};

  const res = {
    setHeader(name: string, value: string | string[]) {
      headers[name.toLowerCase()] = Array.isArray(value) ? value.join(', ') : String(value);
      return this;
    },
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
    end(chunk?: unknown) {
      if (chunk !== undefined) {
        rawBody += Buffer.isBuffer(chunk) ? chunk.toString('utf-8') : String(chunk);
      }
      return this;
    },
  } as unknown as ServerResponse;

  return {
    res,
    getStatus: () => statusCode,
    getBody: () => rawBody,
    getHeaders: () => headers,
  };
}

test('Gamification: all 7 badges unlock when farmer completes field actions', () => {
  const snapshot = computeFarmerGamification({
    farmerProfile: {
      farmerName: 'করিম মিয়া',
      villageOrUnion: 'নন্দীগ্রাম',
      farmArea: '৫',
      farmUnit: 'bigha',
      primaryCrops: ['cal-boro-rice'],
      soilPreference: 'loam',
      updatedAt: new Date().toISOString(),
    },
    isGoogleSignedIn: true,
    bookmarkedTipsCount: 2,
    completedStagesCount: 2,
    diagnosesCount: 1,
    yieldPredictionsCount: 1,
    engagement: {
      voiceCommandsUsed: 1,
      audioGuidesPlayed: 2,
      dailyTasksCompletedDates: {},
      activeDates: [new Date().toISOString().slice(0, 10)],
      lastAwardedBadgeIds: [],
    },
  });

  assert.equal(snapshot.unlockedBadgesCount, 7);
  assert.ok(snapshot.totalPoints >= 300);
  assert.ok(snapshot.badges.find((b) => b.id === 'daily-worker')?.unlocked);
});

test('GPS Weather & Fertilizer Logic: detects zone, scales area, and delays Urea on heavy rain', () => {
  const sylhetZone = detectBangladeshAgroZone(24.89, 91.87);
  assert.equal(sylhetZone.zoneId, 'haor-acidic');
  assert.equal(Math.round(getAreaBighaFactor(33, 'decimal') * 100) / 100, 1);

  const catalog = CROP_FERTILIZER_CATALOG['cal-boro-rice'];
  const rainyDecision = evaluateFertilizerWeatherDecision(
    {
      id: 'current',
      location: {
        lat: 24.89,
        lon: 91.87,
        districtName: 'Sylhet',
        regionName: 'Sylhet',
        source: 'gps',
        detectedMethod: 'gps',
        updatedAt: new Date().toISOString(),
      },
      temperature: 28,
      feelsLike: 30,
      humidity: 88,
      windSpeed: 12,
      windGusts: 18,
      weatherCode: 65,
      precipitation: 8,
      uvIndex: 4,
      soilMoisture: 0.42,
      aqi: 45,
      pm25: 12,
      forecast: [
        {
          date: '2026-12-03',
          tempMax: 29,
          tempMin: 22,
          rainMm: 28,
          rainProb: 85,
          weatherCode: 65,
        },
      ],
      alerts: [],
      fetchedAt: new Date().toISOString(),
    },
    catalog,
    'bn'
  );

  assert.equal(rainyDecision.status, 'delay');
  const advice = buildOfflineFertilizerAiAdvice('cal-boro-rice', 'বোরো ধান', null, 'bn');
  assert.ok(advice.organicTip.length > 10);
  assert.ok(advice.chemicalTip.length > 10);
  assert.equal(/টাকা|দাম|মূল্য|৳/.test(advice.organicTip + advice.chemicalTip), false);
});

test('Voice Command Matcher & Router: maps Bengali intents and crop routes cleanly', () => {
  assert.equal(matchVoiceCommand('আবহাওয়া বলো'), 'read-weather');
  assert.equal(matchVoiceCommand('সারের সময়সূচি দেখাও'), 'read-fertilizer');
  assert.equal(matchVoiceCommand('সারের সময়সূচি বলো'), 'read-fertilizer');
  assert.equal(matchVoiceCommand('Fertilizer schedule'), 'read-fertilizer');
  assert.equal(matchVoiceCommand('ফসল পঞ্জিকা দেখাও'), 'open-calendar');
  assert.equal(matchVoiceCommand('রোগ স্ক্যান খোলো'), 'open-scanner');
  assert.equal(getRoutePath('crops', 'disease-scanner'), '/crops/disease-scanner');
});

test('Vercel API Handlers: health, visitors, feedback, and TTS handle requests cleanly without 5xx', async () => {
  const healthMock = createMockRes();
  healthHandler(createMockReq('GET'), healthMock.res);
  assert.equal(healthMock.getStatus(), 200);
  assert.equal(JSON.parse(healthMock.getBody()).status, 'ok');

  const visitorsHeadMock = createMockRes();
  visitorsHandler(createMockReq('HEAD'), visitorsHeadMock.res);
  assert.equal(visitorsHeadMock.getStatus(), 200);
  assert.equal(visitorsHeadMock.getBody(), '');

  const hitGetMock = createMockRes();
  await visitorsHitHandler(createMockReq('GET'), hitGetMock.res);
  assert.equal(hitGetMock.getStatus(), 200);
  assert.equal(JSON.parse(hitGetMock.getBody()).wsSupported, false);

  const feedbackBadMock = createMockRes();
  await feedbackHandler(createMockReq('POST', { name: 'A', message: 'Hi' }), feedbackBadMock.res);
  assert.equal(feedbackBadMock.getStatus(), 400);

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const ttsFallbackMock = createMockRes();
    await ttsHandler(createMockReq('POST', { text: 'ধানের যত্ন নিন', language: 'bn' }), ttsFallbackMock.res);
    assert.equal(ttsFallbackMock.getStatus(), 200);
    const ttsJson = JSON.parse(ttsFallbackMock.getBody());
    assert.equal(ttsJson.fallback, 'browser-tts');

    const ttsEmptyMock = createMockRes();
    await ttsHandler(createMockReq('POST', { text: '   ', language: 'bn' }), ttsEmptyMock.res);
    assert.equal(ttsEmptyMock.getStatus(), 200);
    assert.equal(JSON.parse(ttsEmptyMock.getBody()).reason, 'empty-text');
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
  }

  for (const handler of [
    diagnoseHandler,
    cropProfileHandler,
    fertilizerPlanHandler,
    yieldPredictHandler,
    pestRadarHandler,
    feedbackHandler,
    ttsHandler,
  ]) {
    const headMock = createMockRes();
    await handler(createMockReq('HEAD'), headMock.res);
    assert.equal(headMock.getStatus(), 200);
  }
});

test('Vercel Deployment Config & Public Assets: valid config, maxDuration, favicon.ico, robots.txt, sitemap.xml, touch icons', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const vercelRaw = fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf-8');
  const vercelCfg = JSON.parse(vercelRaw) as {
    functions?: Record<string, { maxDuration?: number }>;
    rewrites?: Array<{ source: string; destination: string }>;
  };

  assert.equal(vercelCfg.functions?.['api/**/*.ts']?.maxDuration, 60);
  assert.ok(Array.isArray(vercelCfg.rewrites) && vercelCfg.rewrites.length > 0);
  assert.ok(fs.existsSync(path.join(rootDir, 'public', 'favicon.ico')));
  assert.ok(fs.existsSync(path.join(rootDir, 'public', 'robots.txt')));
  assert.ok(fs.existsSync(path.join(rootDir, 'public', 'sitemap.xml')));
  assert.ok(fs.existsSync(path.join(rootDir, 'public', 'apple-touch-icon-precomposed.png')));

  const yieldSrc = fs.readFileSync(path.join(rootDir, 'api', 'yield-predict.ts'), 'utf-8');
  const diagnoseSrc = fs.readFileSync(path.join(rootDir, 'api', 'diagnose.ts'), 'utf-8');
  assert.ok(yieldSrc.includes('3_600_000'), 'yield-predict.ts must cap combined base64 below Vercel 4.5MB limit');
  assert.ok(diagnoseSrc.includes('3_800_000'), 'diagnose.ts must cap image base64 below Vercel 4.5MB limit');
});

test('Disease Scanner Pathology Prompt: prioritizes visual evidence over user hints and discloses unclear symptoms', () => {
  const rootDir = path.resolve(import.meta.dirname, '..');
  for (const relPath of ['server.ts', path.join('api', 'diagnose.ts')]) {
    const src = fs.readFileSync(path.join(rootDir, relPath), 'utf-8');
    assert.ok(src.includes('তুমি একজন উদ্ভিদ রোগ বিশেষজ্ঞ'), `${relPath} missing plant pathology role`);
    assert.ok(src.includes('ভিজ্যুয়াল বৈশিষ্ট্যকে'), `${relPath} missing visual evidence priority`);
    assert.ok(src.includes('সর্বোচ্চ গুরুত্ব দিয়ে সঠিক ফসল ও রোগ শনাক্ত করবে'), `${relPath} missing crop override rule`);
    assert.ok(src.includes('যদি কোনো লক্ষণ অস্পষ্ট হয়'), `${relPath} missing unclear symptom disclosure rule`);
    assert.ok(src.includes('morphologyAnalysis'), `${relPath} missing Plantix morphologyAnalysis field`);
    assert.ok(src.includes('economicThreshold'), `${relPath} missing Plantix economicThreshold field`);
    assert.ok(src.includes('commercialBrands'), `${relPath} missing Bangladesh market commercialBrands field`);
  }
});
