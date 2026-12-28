import { daislyBillingEnabled } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-entitlement';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AppAbility,
  PermissionsService,
} from '@gitroom/backend/services/auth/permissions/permissions.service';
import {
  AbilityPolicy,
  CHECK_POLICIES_KEY,
} from '@gitroom/backend/services/auth/permissions/permissions.ability';
import { Organization, Role } from '@prisma/client';
import { Request } from 'express';
import { Sections, SubscriptionException } from './permission.exception.class';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private _reflector: Reflector,
    private _authorizationService: PermissionsService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & {
      org?: Organization & { subscription?: unknown; users: { role: Role }[] };
    }>();
    const currentOrg = request.org;
    if (
      currentOrg &&
      daislyBillingEnabled(currentOrg.id) &&
      !currentOrg.subscription &&
      ['POST', 'PUT', 'PATCH'].includes(request.method) &&
      !/^\/(?:api\/)?(?:user|daisly-billing|admin|settings|auth)(?:\/|$)/.test(
        request.path
      )
    ) {
      throw new HttpException(
        'Your trial or subscription has ended. Renew to continue publishing.',
        402
      );
    }
    const policyHandlers =
      this._reflector.get<AbilityPolicy[]>(
        CHECK_POLICIES_KEY,
        context.getHandler()
      ) || [];

    // Completing a provider selection updates an existing channel.
    if (
      /^\/(?:api\/)?integrations\/provider\/[^/]+\/connect\/?$/.test(
        request.path
      ) &&
      policyHandlers.every(([, section]) => section === Sections.CHANNEL)
    )
      return true;

    if (!policyHandlers.length) {
      return true;
    }

    if (!currentOrg?.users?.length) throw new ForbiddenException();

    const refreshChannelId =
      typeof request.query?.refresh === 'string'
        ? request.query.refresh
        : undefined;

    const ability = await this._authorizationService.check(
      currentOrg.id,
      currentOrg.createdAt,
      currentOrg.users[0].role,
      policyHandlers,
      refreshChannelId
    );

    if (
      policyHandlers.some(
        (handler) =>
          handler[1] === Sections.ADMIN &&
          !this.execPolicyHandler(handler, ability)
      )
    ) {
      throw new ForbiddenException();
    }

    const item = policyHandlers.find(
      (handler) => !this.execPolicyHandler(handler, ability)
    );

    if (item) {
      throw new SubscriptionException({
        section: item[1],
        action: item[0],
      });
    }

    return true;
  }

  private execPolicyHandler(handler: AbilityPolicy, ability: AppAbility) {
    return ability.can(handler[0], handler[1]);
  }
}
