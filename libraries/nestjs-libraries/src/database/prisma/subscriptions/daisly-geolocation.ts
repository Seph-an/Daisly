import { BlockList, isIP } from 'node:net';
import kenya from './kenya-ip-ranges.json';

// Only Kenyan ranges are needed for the two regional tariffs. The public-domain
// source is recorded in the bundled data and no client IP leaves Daisly.
const local = new BlockList();
local.addSubnet('10.0.0.0', 8);
local.addSubnet('172.16.0.0', 12);
local.addSubnet('192.168.0.0', 16);
local.addSubnet('127.0.0.0', 8);
local.addSubnet('169.254.0.0', 16);
local.addSubnet('100.64.0.0', 10);
local.addSubnet('fc00::', 7, 'ipv6');
local.addSubnet('fe80::', 10, 'ipv6');
local.addAddress('::1', 'ipv6');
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
  // Coolify's edge proxy appends the client and nginx appends the internal
  // proxy. Use the last public address, ignoring earlier client-supplied values.
  const chain = [
    typeof forwardedFor === 'string' ? forwardedFor : '',
    typeof realIp === 'string' ? realIp : '',
  ]
    .filter(Boolean)
    .join(',');
  for (const raw of chain.split(',').reverse()) {
    const ip = raw.trim().replace(/^::ffff:(?=\d)/i, '');
    const version = isIP(ip);
    if (!version) continue;
    const type = version === 4 ? 'ipv4' : 'ipv6';
    if (local.check(ip, type)) continue;
    return ranges.check(ip, type) ? 'KE' : 'GLOBAL';
  }
  return 'GLOBAL';
}
