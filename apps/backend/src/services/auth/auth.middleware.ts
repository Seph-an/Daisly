import { daislyBillingEnabled } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-entitlement';
import { SubscriptionService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/subscription.service';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { User } from '@prisma/client';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { UsersService } from '@gitroom/nestjs-libraries/database/prisma/users/users.service';
import { getCookieUrlFromDomain } from '@gitroom/helpers/subdomain/subdomain.management';
import { HttpForbiddenException } from '@gitroom/nestjs-libraries/services/exception.filter';
import { matchesSession } from './account-token';
import { setSentryUserContext } from '@gitroom/nestjs-libraries/sentry/initialize.sentry';
import {
  logger,
  errorType,
  errorMessage,
} from '@gitroom/nestjs-libraries/sentry/logger';

// Explicit auth headers also support native clients and server-side requests.
function trustedBrowserRequest(req: Request) {
  if (!req.cookies.auth) return true;
  const read = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (read && !req.headers.origin) return true;
  const source = req.headers.origin || req.headers.referer;
  if (!source)
    return (
      !!req.headers.auth || req.headers['sec-fetch-site'] === 'same-origin'
    );
  try {
    const origin = new URL(source).origin;
    return (
      origin !== 'null' &&
      [process.env.FRONTEND_URL, process.env.MAIN_URL].some(
        (url) => url && new URL(url).origin === origin
      )
    );
  } catch {
    return false;
  }
}

export const removeAuth = (res: Response) => {
  res.cookie('auth', '', {
    domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
    ...(!process.env.NOT_SECURED
      ? {
          secure: true,
          httpOnly: true,
          sameSite: 'none',
        }
      : {}),
    expires: new Date(0),
    maxAge: -1,
  });
  res.header('logout', 'true');
};

// the selected org or impersonated user is gone: refuse the request instead
// of running it elsewhere, and let the app reload without the stale cookie
const refuseStaleSelection = (res: Response, cookie: string) => {
  res.cookie(cookie, '', {
    domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
    ...(!process.env.NOT_SECURED
      ? {
          secure: true,
          httpOnly: true,
          sameSite: 'none',
        }
      : {}),
    expires: new Date(0),
    maxAge: -1,
  });
  res.header('reload', 'true');
  res.status(403).send();
};

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(
    private _organizationService: OrganizationService,
    private _userService: UsersService,
    private _subscriptionService: SubscriptionService
  ) {}
  async use(req: Request, res: Response, next: NextFunction) {
    res.header('Cache-Control', 'private, no-store');
    res.header('X-Content-Type-Options', 'nosniff');
    if (!trustedBrowserRequest(req)) {
      res.status(403).send();
      return;
    }
    const auth = req.headers.auth || req.cookies.auth;
    if (!auth) {
      throw new HttpForbiddenException();
    }
    try {
      const payload = AuthService.verifyJWT(auth);
      if (
        typeof payload !== 'object' ||
        typeof payload.id !== 'string' ||
        !payload.id
      ) {
        throw new HttpForbiddenException();
      }
      const account = await this._userService.getUserById(payload.id);
      if (
        !account?.activated ||
        account.deletedAt ||
        !matchesSession(payload, account)
      ) {
        throw new HttpForbiddenException();
      }

      const impersonate =
        account.isSuperAdmin &&
        (req.cookies.impersonate || req.headers.impersonate);
      let user: User = account;
      let org: Awaited<
        ReturnType<OrganizationService['getOrgsByUserId']>
      >[number];
      if (impersonate) {
        const target = await this._organizationService.getUserOrg(impersonate);
        if (
          !target?.user.activated ||
          target.user.deletedAt ||
          target.organization.deletedAt
        ) {
          refuseStaleSelection(res, 'impersonate');
          return;
        }
        user = { ...target.user, isSuperAdmin: true };
        org = target.organization;
      } else {
        const selected = req.cookies.showorg || req.headers.showorg;
        const organizations = (
          await this._organizationService.getOrgsByUserId(user.id)
        ).filter(
          (org) =>
            !org.deletedAt &&
            org.users.some(
              (member) => member.userId === user.id && !member.disabled
            )
        );
        org = selected
          ? organizations.find((org) => org.id === selected)
          : organizations.find((org) => org.subscription) || organizations[0];
        if (!org && selected) {
          refuseStaleSelection(res, 'showorg');
          return;
        }
        if (!org) throw new HttpForbiddenException();
      }

      const membership = org.users.find(
        (member) => member.userId === user.id && !member.disabled
      );
      if (!membership) {
        refuseStaleSelection(res, 'impersonate');
        return;
      }

      // An older tab may still be showing the identity that preceded a cookie change.
      const expected = req.headers['x-daisly-context'];
      if (expected !== undefined && expected !== `${user.id}:${org.id}`) {
        res.header('reload', 'true');
        res.status(409).send();
        return;
      }

      if (daislyBillingEnabled(org.id)) {
        Object.assign(org, {
          subscription: await this._subscriptionService.getSubscription(org.id),
        });
      }
      if (!impersonate && !org.apiKey) {
        await this._organizationService.updateApiKey(org.id);
      }
      const { password, ...profile } = user;
      Object.assign(req, {
        user: profile,
        org: { ...org, users: [membership] },
      });
      setSentryUserContext({
        userId: user.id,
        email: user.email,
        orgId: org.id,
        paymentId: org.paymentId,
      });
      if (impersonate) {
        logger.info('impersonation_started', {
          actor_id: account.id,
          user_id: user.id,
          org_id: org.id,
          request_path: req.path,
        });
      }
    } catch (err) {
      logger.warn('auth_rejected', {
        rejected_scope: 'user',
        request_path: req.path,
        error_type: errorType(err),
        error_message: errorMessage(err),
      });
      throw new HttpForbiddenException();
    }
    next();
  }
}
