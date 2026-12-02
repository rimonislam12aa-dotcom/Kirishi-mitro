import type { IncomingMessage, ServerResponse } from 'http';
import fs from 'fs';
import path from 'path';

const STORE_PATH = path.join('/tmp', 'krishi-mitra-visitors.json');

interface VisitorStore {
  totalVisits: number;
  uniqueVisitorIds: string[];
  dailyVisits: Record<string, number>;
  dailyUniqueVisitors: Record<string, string[]>;
  recentEventIds?: string[];
  lastVisitAt: string;
}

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

export default async function handler(req: JsonReq, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  if (req.method === 'OPTIONS' || req.method === 'HEAD') {
    res.statusCode = req.method === 'OPTIONS' ? 204 : 200;
    res.end();
    return;
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  try {
    let store: VisitorStore = {
      totalVisits: 0,
      uniqueVisitorIds: [],
      dailyVisits: { [todayKey]: 0 },
      dailyUniqueVisitors: { [todayKey]: [] },
      recentEventIds: [],
      lastVisitAt: new Date().toISOString(),
    };

    try {
      if (fs.existsSync(STORE_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as Partial<VisitorStore>;
        store = {
          totalVisits: typeof parsed.totalVisits === 'number' ? parsed.totalVisits : 0,
          uniqueVisitorIds: Array.isArray(parsed.uniqueVisitorIds)
            ? Array.from(new Set(parsed.uniqueVisitorIds.filter((x): x is string => typeof x === 'string')))
            : [],
          dailyVisits: parsed.dailyVisits && typeof parsed.dailyVisits === 'object' ? parsed.dailyVisits : {},
          dailyUniqueVisitors:
            parsed.dailyUniqueVisitors && typeof parsed.dailyUniqueVisitors === 'object'
              ? parsed.dailyUniqueVisitors
              : {},
          recentEventIds: Array.isArray(parsed.recentEventIds)
            ? parsed.recentEventIds.filter((x): x is string => typeof x === 'string').slice(-1000)
            : [],
          lastVisitAt: typeof parsed.lastVisitAt === 'string' ? parsed.lastVisitAt : new Date().toISOString(),
        };
      }
    } catch {
      // Use fresh store
    }

    if (!Array.isArray(store.dailyUniqueVisitors[todayKey])) {
      store.dailyUniqueVisitors[todayKey] = [];
    }

    const isPost = req.method === 'POST';
    const body = isPost ? await parseJsonBody(req) : {};
    const sanitized =
      typeof body.visitorId === 'string'
        ? body.visitorId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '';
    const sanitizedEventId =
      typeof body.eventId === 'string'
        ? body.eventId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80)
        : '';
    const countVisit = isPost && body.countVisit !== false;

    if (isPost && (countVisit || sanitized.length >= 4)) {
      const visitorId = sanitized.length >= 4 ? sanitized : `anon_${Date.now()}`;
      const recentEvents = store.recentEventIds ?? [];
      const isDuplicateEvent = Boolean(sanitizedEventId && recentEvents.includes(sanitizedEventId));

      if (countVisit && !isDuplicateEvent) {
        store.totalVisits += 1;
        store.dailyVisits[todayKey] = (store.dailyVisits[todayKey] ?? 0) + 1;
        store.lastVisitAt = new Date().toISOString();
        if (sanitizedEventId) {
          recentEvents.push(sanitizedEventId);
          if (recentEvents.length > 1000) {
            recentEvents.splice(0, recentEvents.length - 1000);
          }
          store.recentEventIds = recentEvents;
        }
      }

      if (!store.uniqueVisitorIds.includes(visitorId)) {
        store.uniqueVisitorIds.push(visitorId);
      }
      if (!store.dailyUniqueVisitors[todayKey].includes(visitorId)) {
        store.dailyUniqueVisitors[todayKey].push(visitorId);
      }

      try {
        fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf-8');
      } catch {
        // Ignore /tmp write error
      }
    }

    const uniqueVisitors = store.uniqueVisitorIds.length;
    const totalVisits = Math.max(store.totalVisits, uniqueVisitors);
    const todayUniqueVisitors = store.dailyUniqueVisitors[todayKey]?.length ?? 0;
    const todayVisits = Math.max(store.dailyVisits[todayKey] ?? 0, todayUniqueVisitors);
    const returningVisits = Math.max(0, totalVisits - uniqueVisitors);
    const avgViewsPerVisitor =
      uniqueVisitors > 0 ? Math.round((totalVisits / uniqueVisitors) * 10) / 10 : 0;

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        totalVisits,
        todayVisits,
        uniqueVisitors,
        todayUniqueVisitors,
        returningVisits,
        avgViewsPerVisitor,
        activeNow: 1,
        lastVisitAt: store.lastVisitAt,
        wsSupported: false,
      })
    );
  } catch {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        totalVisits: 1,
        todayVisits: 1,
        uniqueVisitors: 1,
        todayUniqueVisitors: 1,
        returningVisits: 0,
        avgViewsPerVisitor: 1,
        activeNow: 1,
        lastVisitAt: new Date().toISOString(),
        wsSupported: false,
      })
    );
  }
}
