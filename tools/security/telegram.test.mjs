import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, it, vi } from 'vitest';
import { TelegramProvider } from '@gitroom/nestjs-libraries/integrations/social/telegram.provider';

vi.mock('@gitroom/nestjs-libraries/redis/redis.service', () => ({
  ioRedis: { get: async () => '-10034', del: vi.fn() },
}));

const post = (paths = []) => ({
  id: 'draft',
  message: '<strong>Hello</strong>',
  media: paths.map((path) => ({ path })),
});

beforeEach(() => {
  vi.stubEnv('TELEGRAM_TOKEN', 'test-token');
  vi.stubGlobal('fetch', vi.fn());
});

it('loads without Telegram credentials and uses the real client to thread replies', async () => {
  vi.stubEnv('TELEGRAM_TOKEN', undefined);
  const provider = new TelegramProvider();
  vi.stubEnv('TELEGRAM_TOKEN', 'test-token');
  fetch.mockResolvedValue(
    Response.json({ ok: true, result: { message_id: 23 } })
  );
  const [result] = await provider.comment('channel', '5', '12', '-10034', [
    post(),
  ]);
  const [url, options] = fetch.mock.calls[0];
  expect(String(url)).toBe(
    'https://api.telegram.org/bottest-token/sendMessage'
  );
  expect(options.redirect).toBe('error');
  expect(Object.fromEntries(options.body)).toMatchObject({
    chat_id: '-10034',
    text: '<b>Hello</b>',
    parse_mode: 'HTML',
    reply_parameters: '{"message_id":12}',
  });
  expect(result.releaseURL).toBe('https://t.me/channel/23');
});

it('uploads only validated local paths and leaves remote media for Telegram', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'telegram-'));
  vi.stubEnv('UPLOAD_DIRECTORY', dir);
  try {
    const local = join(dir, 'post.jpg');
    await writeFile(local, 'sample');
    const provider = new TelegramProvider();
    await expect(
      provider.post('channel', '34', [post([join(dir, '..', 'other.jpg')])])
    ).rejects.toMatchObject({ type: 'bad_body' });
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockResolvedValue(
      Response.json({ ok: true, result: [{ message_id: 1 }] })
    );
    const remote = 'https://cdn.example.org/clip.mp4?version=1';
    await provider.post('channel', '34', [post([local, remote])]);
    const [url, options] = fetch.mock.calls[0];
    const form = await new Request(url, options).formData();
    const [photo, video] = JSON.parse(form.get('media'));
    expect(photo).toMatchObject({ type: 'photo', caption: '<b>Hello</b>' });
    const file = form.get(photo.media.slice('attach://'.length));
    expect(file.type).toBe('image/jpeg');
    expect(await file.text()).toBe('sample');
    expect(video).toMatchObject({ type: 'video', media: remote });
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it('surfaces a rejected post without retrying', async () => {
  fetch.mockResolvedValue(
    Response.json(
      {
        ok: false,
        error_code: 400,
        description: 'Bad Request: failed to get HTTP URL content',
      },
      { status: 400 }
    )
  );
  await expect(
    new TelegramProvider().post('channel', '34', [post()])
  ).rejects.toMatchObject({ type: 'bad_body', nonRetryable: true });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('keeps the bot token out of the picture sent to storage', async () => {
  fetch
    .mockResolvedValueOnce(
      Response.json({
        ok: true,
        result: {
          id: -10034,
          title: 'Channel',
          photo: { big_file_id: 'photo' },
        },
      })
    )
    .mockResolvedValueOnce(
      Response.json({ ok: true, result: { file_path: 'photo.jpg' } })
    )
    .mockResolvedValueOnce(new Response('photo'));
  const chat = await new TelegramProvider().authenticate({
    codeVerifier: 'code',
  });
  expect(chat.picture).toBe('data:image/jpeg;base64,cGhvdG8=');
});
