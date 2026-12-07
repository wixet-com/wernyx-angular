/*
 * FAKE data for the wx-chart stories and tests.
 * ⚠ Only for stories and tests: components never import from here.
 */
import { addDays, type WxIsoDate } from '../date/date-utils';

/** Seeded pseudo-random generator: screenshots always come out the same. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const random = seeded(42);
const START: WxIsoDate = '2026-07-01';

/** 92 days of requests to two services, with a gentle trend and quiet weekends. */
export const DAILY_REQUESTS = Array.from({ length: 92 }, (_, i) => {
  const day = addDays(START, i);
  const weekend = [0, 6].includes(new Date(`${day}T00:00`).getDay());
  const base = (weekend ? 0.55 : 1) * (1200 + i * 9);
  return {
    day,
    emotions: Math.round(base * (0.85 + random() * 0.3)),
    transcription: Math.round(base * 0.6 * (0.8 + random() * 0.4)),
  };
});

export const MONTHLY_MINUTES = [
  { month: 'Jan', processed: 820, failed: 34 },
  { month: 'Feb', processed: 932, failed: 28 },
  { month: 'Mar', processed: 1101, failed: 41 },
  { month: 'Apr', processed: 1234, failed: 22 },
  { month: 'May', processed: 1390, failed: 37 },
  { month: 'Jun', processed: 1288, failed: 19 },
];

export const VIDEO_STATUSES = [
  { name: 'Processed', value: 1048 },
  { name: 'Processing', value: 235 },
  { name: 'Pending', value: 180 },
  { name: 'Failed', value: 42 },
];

export const TOP_COLLECTIONS = [
  { name: 'Customer interviews', videos: 412 },
  { name: 'Product demos', videos: 318 },
  { name: 'Support calls', videos: 276 },
  { name: 'Webinars', videos: 154 },
  { name: 'Onboarding', videos: 97 },
];
