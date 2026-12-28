import { BlockList, isIP } from 'node:net';
import { forwardedClientIp } from '../../../throttler/forwarded-client-ip';
import kenya from './kenya-ip-ranges.json';

// Only Kenyan ranges are needed for the two regional tariffs. The public-domain
// source is recorded in the bundled data and no client IP leaves Daisly.
const ranges = new BlockList();
for (const [start, end] of kenya.ranges['4'])
  ranges.addRange(start, end, 'ipv4');
for (const [start, end] of kenya.ranges['6'])
  ranges.addRange(start, end, 'ipv6');

export type BillingRegion = 'KE' | 'GLOBAL';

export function detectBillingRegion(
  forwardedFor?: string | string[],
  realIp?: string | string[]
): BillingRegion {
  const ip = forwardedClientIp(forwardedFor, realIp);
  if (!ip) return 'GLOBAL';
  return ranges.check(ip, isIP(ip) === 4 ? 'ipv4' : 'ipv6') ? 'KE' : 'GLOBAL';
}
