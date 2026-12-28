import { createRequire } from 'node:module';
import { expect, it } from 'vitest';
import { v4, validate } from 'uuid';
import i18next from 'i18next';

it('initializes the wallet adapters and builds a Solana connection without a network call', () => {
  const require = createRequire(import.meta.url);
  const {
    TorusWalletAdapter,
    PhantomWalletAdapter,
  } = require('@postiz/wallets');
  const { Connection, clusterApiUrl } = require('@solana/web3.js');
  const url = clusterApiUrl('mainnet-beta');
  expect(new Connection(url).rpcEndpoint).toBe(url);
  expect(new TorusWalletAdapter().name).toBe('Torus');
  expect(new PhantomWalletAdapter().name).toBe('Phantom');
});

it('generates IDs and interpolates translations', async () => {
  const i18n = i18next.createInstance();
  await i18n.init({
    lng: 'en',
    resources: { en: { translation: { post: 'Post {{id}}' } } },
  });
  const id = v4();
  expect(validate(id)).toBe(true);
  expect(i18n.t('post', { id })).toBe('Post ' + id);
});

it('retains the selector and URL decoder interfaces used by integrations', () => {
  const require = createRequire(import.meta.url);
  const $ = require('cheerio').load('<main><a href="/blog">Blog</a></main>');
  expect($('main > a[href]').attr('href')).toBe('/blog');
  expect(
    require('query-string').parse('caption=Tea%20%26%20coffee').caption
  ).toBe('Tea & coffee');
});
