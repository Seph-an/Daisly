import {
  AuthTokenDetails,
  PostDetails,
  PostResponse,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import dayjs from 'dayjs';
import {
  BadBody,
  SocialAbstract,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
//@ts-ignore
import mime from 'mime';
import { Api, InputFile, TelegramApiError } from 'node-telegram-bot-api';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { Integration } from '@prisma/client';
import striptags from 'striptags';
import { toDataURL } from 'qrcode';

// Added to support local storage posting
const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5000';
const mediaStorage = process.env.STORAGE_PROVIDER || 'local';

export class TelegramProvider extends SocialAbstract implements SocialProvider {
  // Telegram is optional. Only construct its client when this provider is used.
  private client?: Api;
  private get bot() {
    return (this.client ??= new Api(process.env.TELEGRAM_TOKEN!, {
      // The workflow owns retries. Replaying a POST can duplicate a publication.
      maxRetries: 0,
      fetch: (url, init) => fetch(url, { ...init, redirect: 'error' }),
    }));
  }

  private async chatPhoto(fileId: string): Promise<string> {
    // The Telegram download URL contains the bot secret. Only pass image bytes
    // to the storage service, which checks the real file type before saving.
    try {
      const file = await this.bot.getFile({ file_id: fileId });
      if (!file.file_path) return '';
      const response = await fetch(
        `https://api.telegram.org/file/bot${process.env.TELEGRAM_TOKEN}/${file.file_path}`,
        { redirect: 'error', signal: AbortSignal.timeout(15000) }
      );
      if (!response.ok) return '';
      const bytes = Buffer.from(await response.arrayBuffer());
      return `data:image/jpeg;base64,${bytes.toString('base64')}`;
    } catch {
      // An unavailable avatar should not prevent linking the chat.
      return '';
    }
  }

  override maxConcurrentJob = 3; // Telegram has moderate bot API limits
  identifier = 'telegram';
  name = 'Telegram';
  isBetweenSteps = false;
  isWeb3 = true;
  scopes = [] as string[];
  editor = 'html' as const;
  maxLength() {
    return 4096;
  }

  async refreshToken(refresh_token: string): Promise<AuthTokenDetails> {
    return {
      refreshToken: '',
      expiresIn: 0,
      accessToken: '',
      id: '',
      name: '',
      picture: '',
      username: '',
    };
  }

  async generateAuthUrl() {
    const state = makeSecureId(17);
    const word = makeSecureId(10);
    return {
      url: `${word}||${state}`,
      codeVerifier: word,
      state,
    };
  }

  async authenticate(params: {
    code: string;
    codeVerifier: string;
    refresh?: string;
  }) {
    const pairKey = `telegramPair:${params.codeVerifier}`;
    const pairedChatId = await ioRedis.get(pairKey);
    if (!pairedChatId) {
      return 'No chat found';
    }
    await ioRedis.del(pairKey);

    const chat = await this.bot.getChat({ chat_id: pairedChatId });

    if (!chat?.id) {
      return 'No chat found';
    }

    const photo = !chat?.photo?.big_file_id
      ? ''
      : await this.chatPhoto(chat.photo.big_file_id);

    // Modified id to work with chat.username (public groups/channels) or chat.id (private groups/channels) when chat.username is not available
    return {
      id: String(chat.username ? chat.username : chat.id),
      name: chat.title!,
      accessToken: String(chat.id),
      refreshToken: '',
      expiresIn: dayjs().add(200, 'year').unix() - dayjs().unix(),
      picture: photo || '',
      username: chat.username!,
    };
  }

  async getBotLinks() {
    const { username } = await this.bot.getMe();
    const channel = `https://t.me/${username}?startchannel&admin=post_messages+delete_messages`;
    const group = `https://t.me/${username}?startgroup&admin=delete_messages`;
    return {
      username,
      channel: { url: channel, qrCode: await toDataURL(channel) },
      group: { url: group, qrCode: await toDataURL(group) },
    };
  }

  async getBotId(query: { id?: number; word: string }) {
    // Added allowed_updates Ensure only necessary updates are fetched
    const res = await this.bot.getUpdates({
      ...(query.id ? { offset: query.id } : {}),
      allowed_updates: ['message', 'channel_post'],
    });
    const isConnect = (text?: string) =>
      text?.replace(/^\/connect@\w+ /, '/connect ') ===
      `/connect ${query.word}`;
    const match = res
      .map((update) => {
        if ('message' in update) return update.message;
        if ('channel_post' in update) return update.channel_post;
        return undefined;
      })
      .find((post) => post?.chat?.id && isConnect(post.text));
    const chatId = match?.chat.id;
    if (chatId) {
      await ioRedis.set(
        `telegramPair:${query.word}`,
        String(chatId),
        'EX',
        3600
      );
      //get the numberic ID of the bot
      const botId = (await this.bot.getMe()).id;
      // check if the bot is an admin in the chat
      const isAdmin = await this.botIsAdmin(chatId, botId);
      // get the messageId of the message that triggered the connection
      const connectMessageId = match.message_id;

      if (!isAdmin) {
        // alternatively you can replace this with a console.log if you do not want to inform the user of the bot's admin status
        await this.bot.sendMessage({
          chat_id: chatId,
          text: "Connection Successful. I don't have admin privileges to delete these messages, please go ahead and remove them yourself.",
        });
      } else {
        // Delete the message that triggered the connection
        await this.bot.deleteMessage({
          chat_id: chatId,
          message_id: connectMessageId,
        });
        // Send success message to the chat
        const successMessage = await this.bot.sendMessage({
          chat_id: chatId,
          text: 'Connection Successful. Message will be deleted in 10 seconds.',
        });
        // Delete the success message after 10 seconds
        setTimeout(async () => {
          await this.bot.deleteMessage({
            chat_id: chatId,
            message_id: successMessage.message_id,
          });
          console.log('Success message deleted.');
        }, 10000);
      }
    }

    // modified lastChatId to work with any type of channel (private/public groups/channels)
    return chatId
      ? { chatId }
      : res.length > 0
      ? {
          lastChatId: res[res.length - 1].update_id + 1,
        }
      : {};
  }

  private processMedia(mediaFiles: PostDetails['media']) {
    return (mediaFiles || []).map((media) => {
      let mediaUrl = media.path;
      if (mediaStorage === 'local' && mediaUrl.startsWith(frontendURL)) {
        mediaUrl = mediaUrl.replace(frontendURL, '');
      }
      const remote = /^https?:\/\//i.test(mediaUrl);
      const path = remote
        ? new URL(mediaUrl).pathname
        : this.localMediaPath(mediaUrl, 'telegram-error');
      const contentType = mime.getType(path) || 'application/octet-stream';
      const type: 'photo' | 'video' | 'document' = contentType.startsWith(
        'image/'
      )
        ? 'photo'
        : contentType.startsWith('video/')
        ? 'video'
        : 'document';

      // Remote URLs go directly to Telegram. Only validated uploads can be
      // opened from disk, including those nested inside a media group.
      const source = remote
        ? mediaUrl
        : new InputFile(
            () =>
              Readable.toWeb(
                createReadStream(path)
              ) as ReadableStream<Uint8Array>,
            { filename: path.split('/').pop(), contentType }
          );
      return { type, media: source };
    });
  }

  private async sendMessage(
    accessToken: string,
    message: PostDetails,
    replyToMessageId?: number
  ): Promise<number | null> {
    try {
      return await this.sendMessageInternal(
        accessToken,
        message,
        replyToMessageId
      );
    } catch (error: any) {
      // A Telegram 400 is a permanent rejection of this request (caption too
      // long, media Telegram could not download, ...): retrying it can never
      // succeed, so surface it to the user instead.
      if (error instanceof TelegramApiError && error.errorCode === 400) {
        const body = {
          error_code: error.errorCode,
          description: error.description,
        };
        const description = (body.description || '').replace(
          'Bad Request: ',
          ''
        );
        throw new BadBody(
          'telegram-error',
          JSON.stringify(body),
          Buffer.from(JSON.stringify(body)),
          description === 'failed to get HTTP URL content'
            ? 'Telegram could not download your media file, please check the file and try again'
            : `Telegram rejected the post: ${description}`
        );
      }
      throw error;
    }
  }

  private async sendMessageInternal(
    accessToken: string,
    message: PostDetails,
    replyToMessageId?: number
  ): Promise<number | null> {
    let messageId: number | null = null;
    const mediaFiles = message.media || [];
    const text = striptags(message.message || '', ['u', 'strong', 'p', 'br'])
      .replace(/<strong>/g, '<b>')
      .replace(/<\/strong>/g, '</b>')
      .replace(/<p>(.*?)<\/p>/g, '$1\n')
      .replace(/<br[^>]*>/gi, '\n');

    const processedMedia = this.processMedia(mediaFiles);

    const options = {
      chat_id: accessToken,
      parse_mode: 'HTML' as const,
      ...(replyToMessageId
        ? { reply_parameters: { message_id: replyToMessageId } }
        : {}),
    };
    if (!processedMedia.length) {
      return (await this.bot.sendMessage({ ...options, text })).message_id;
    }

    // Albums require 2–10 items. Send a trailing single item separately.
    for (let i = 0; i < processedMedia.length; i += 10) {
      const group = processedMedia.slice(i, i + 10);
      const caption = i === 0 ? text : undefined;
      const reply = i === 0 ? options.reply_parameters : undefined;
      if (group.length === 1) {
        const { type, media } = group[0];
        const params = { ...options, caption, reply_parameters: reply };
        const response =
          type === 'video'
            ? await this.bot.sendVideo({ ...params, video: media })
            : type === 'photo'
            ? await this.bot.sendPhoto({ ...params, photo: media })
            : await this.bot.sendDocument({ ...params, document: media });
        if (i === 0) messageId = response.message_id;
      } else {
        const response = await this.bot.sendMediaGroup({
          chat_id: accessToken,
          reply_parameters: reply,
          media: group.map((item, index) => ({
            ...item,
            caption: index === 0 ? caption : undefined,
            parse_mode: 'HTML' as const,
          })),
        });
        if (i === 0) messageId = response[0].message_id;
      }
    }

    return messageId;
  }

  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails[]
  ): Promise<PostResponse[]> {
    const [firstPost] = postDetails;

    const messageId = await this.sendMessage(accessToken, firstPost);

    // for private groups/channels message.id is undefined so the link generated by Postiz will be unusable "https://t.me/c/undefined/16"
    // to avoid that, we use accessToken instead of message.id and we generate the link manually removing the -100 from the start.
    if (messageId) {
      return [
        {
          id: firstPost.id,
          postId: String(messageId),
          releaseURL: `https://t.me/${
            id !== 'undefined' ? id : `c/${accessToken.replace('-100', '')}`
          }/${messageId}`,
          status: 'completed',
        },
      ];
    }

    return [];
  }

  async comment(
    id: string,
    postId: string,
    lastCommentId: string | undefined,
    accessToken: string,
    postDetails: PostDetails[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const [commentPost] = postDetails;
    const replyToId = Number(lastCommentId || postId);

    const messageId = await this.sendMessage(
      accessToken,
      commentPost,
      replyToId
    );

    if (messageId) {
      return [
        {
          id: commentPost.id,
          postId: String(messageId),
          releaseURL: `https://t.me/${
            id !== 'undefined' ? id : `c/${accessToken.replace('-100', '')}`
          }/${messageId}`,
          status: 'completed',
        },
      ];
    }

    return [];
  }

  async botIsAdmin(chatId: number, botId: number): Promise<boolean> {
    try {
      const chatMember = await this.bot.getChatMember({
        chat_id: chatId,
        user_id: botId,
      });

      if (
        chatMember.status === 'administrator' ||
        chatMember.status === 'creator'
      ) {
        const permissions =
          'can_delete_messages' in chatMember && chatMember.can_delete_messages;
        return !!permissions; // Return true if bot can delete messages
      }

      return false;
    } catch (error) {
      console.error('Error checking bot privileges:', error);
      return false;
    }
  }
}
