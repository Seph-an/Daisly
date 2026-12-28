import { describe, expect, it } from 'vitest';
import { featuredChannels, featuredNetworks } from './featured-channels';

describe('Daisly channel discovery', () => {
  it('features eleven networks and keeps all supported account choices together', () => {
    const ids = [
      'youtube',
      'x',
      'tiktok',
      'tiktok-business',
      'facebook',
      'pinterest',
      'instagram',
      'instagram-standalone',
      'linkedin',
      'linkedin-page',
      'gmb',
      'discord',
      'twitch',
      'slack',
    ];
    const available = [...ids, 'other'].reverse().map((identifier) => ({
      identifier,
      name: identifier,
    }));
    const channels = featuredChannels(available);
    expect(featuredNetworks).toHaveLength(11);
    expect(channels.map((channel) => channel.identifier)).toEqual(ids);
    expect(
      channels.find((channel) => channel.identifier === 'facebook')?.name
    ).toBe('Facebook Page');
    expect(new Set(channels.map((channel) => channel.name)).size).toBe(
      ids.length
    );
  });

  it('preserves connection options and never inserts an unavailable variant', () => {
    const page = {
      identifier: 'linkedin-page',
      name: 'Page',
      isExternal: true,
      toolTip: 'Connect a page',
    };
    expect(featuredChannels([page])).toEqual([
      { ...page, name: 'LinkedIn Page' },
    ]);
    expect(page.name).toBe('Page');
    expect(featuredChannels([])).toEqual([]);
  });
});
