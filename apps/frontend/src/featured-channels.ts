// Display choices only. Existing connections, scheduled posts and reconnects
// continue to use their original provider identifiers.
export const featuredNetworks = [
  { identifier: 'youtube', name: 'YouTube' },
  { identifier: 'x', name: 'X (Twitter)' },
  {
    identifier: 'tiktok',
    name: 'TikTok',
    alternate: { identifier: 'tiktok-business', name: 'TikTok Business' },
  },
  { identifier: 'facebook', name: 'Facebook', connectionName: 'Facebook Page' },
  { identifier: 'pinterest', name: 'Pinterest' },
  {
    identifier: 'instagram',
    name: 'Instagram',
    connectionName: 'Instagram Business',
    alternate: {
      identifier: 'instagram-standalone',
      name: 'Instagram Standalone',
    },
  },
  {
    identifier: 'linkedin',
    name: 'LinkedIn',
    alternate: { identifier: 'linkedin-page', name: 'LinkedIn Page' },
  },
  { identifier: 'gmb', name: 'Google My Business' },
  { identifier: 'discord', name: 'Discord' },
  { identifier: 'twitch', name: 'Twitch' },
  { identifier: 'slack', name: 'Slack' },
];

export function featuredChannels<
  T extends { identifier: string; name: string }
>(available: T[]) {
  const providers = new Map(
    available.map((entry) => [entry.identifier, entry])
  );
  return featuredNetworks.flatMap(
    ({ identifier, name, connectionName, alternate }) => {
      const primary = { identifier, name: connectionName ?? name };
      return (alternate ? [primary, alternate] : [primary]).flatMap(
        (choice) => {
          const provider = providers.get(choice.identifier);
          return provider ? [{ ...provider, name: choice.name }] : [];
        }
      );
    }
  );
}
