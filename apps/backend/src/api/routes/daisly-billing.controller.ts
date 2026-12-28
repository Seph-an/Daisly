import { detectBillingRegion } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-geolocation';
import { SkipThrottle } from '@nestjs/throttler';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  RawBodyRequest,
} from '@nestjs/common';
import { Organization, User } from '@prisma/client';
import { Request } from 'express';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { DaislyBillingService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-billing.service';

@Controller('/daisly-billing')
export class DaislyBillingController {
  constructor(private readonly billing: DaislyBillingService) {}

  @Get()
  status(@GetOrgFromRequest() org: Organization, @Req() req: Request) {
    return this.billing.status(
      org.id,
      detectBillingRegion(
        req.headers['x-forwarded-for'],
        req.headers['x-real-ip']
      ),
      this.canManageBilling(org, req)
    );
  }

  private canManageBilling(org: Organization, req: Request) {
    const membership = (org as Organization & { users: { role: string }[] })
      .users?.[0];
    return (
      !!membership &&
      ['ADMIN', 'SUPERADMIN'].includes(membership.role) &&
      !req.cookies.impersonate &&
      !req.headers.impersonate
    );
  }

  @Post('/checkout')
  checkout(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Body() quote: { amount: number; currency: string }
  ) {
    if (!this.canManageBilling(org, req)) throw new ForbiddenException();
    return this.billing.checkout(
      org.id,
      user.email,
      detectBillingRegion(
        req.headers['x-forwarded-for'],
        req.headers['x-real-ip']
      ),
      quote
    );
  }

  @Post('/verify/:reference')
  verify(
    @GetOrgFromRequest() org: Organization,
    @Param('reference') reference: string,
    @Req() req: Request
  ) {
    if (!this.canManageBilling(org, req)) throw new ForbiddenException();
    return this.billing.verify(reference, org.id);
  }

  @Get('/admin')
  list(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Query('page') page: string,
    @Query('search') search: string
  ) {
    if (req.cookies.impersonate || req.headers.impersonate)
      throw new ForbiddenException();
    return this.billing.list(user, page, search);
  }

  @Post('/admin/prices')
  updatePrices(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Body() body: { kesAmount: number; usdAmount: number }
  ) {
    if (req.cookies.impersonate || req.headers.impersonate)
      throw new ForbiddenException();
    return this.billing.updatePrices(user, body);
  }

  @Post('/admin/access')
  grant(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Body() body: { email: string; granted: boolean }
  ) {
    if (req.cookies.impersonate || req.headers.impersonate)
      throw new ForbiddenException();
    return this.billing.grant(user, body);
  }
}

@Controller('/daisly-pricing')
export class DaislyPricingController {
  constructor(private readonly billing: DaislyBillingService) {}
  @Get()
  price(@Req() req: Request) {
    return this.billing.price(
      detectBillingRegion(
        req.headers['x-forwarded-for'],
        req.headers['x-real-ip']
      )
    );
  }
}

@Controller('/daisly-payment')
export class DaislyPaymentController {
  constructor(private readonly billing: DaislyBillingService) {}

  @Post('/webhook')
  @SkipThrottle()
  @HttpCode(200)
  webhook(@Req() req: RawBodyRequest<Request>) {
    return this.billing.webhook(
      req.rawBody,
      req.headers['x-paystack-signature']
    );
  }
}
