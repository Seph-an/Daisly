import {
  INestApplication,
  MiddlewareConsumer,
  Module,
  NestModule,
} from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { AuthMiddleware } from '@gitroom/backend/services/auth/auth.middleware';
import { AuthService } from '@gitroom/backend/services/auth/auth.service';
import { issueAccountToken } from '@gitroom/backend/services/auth/account-token';
import { UsersController } from '@gitroom/backend/api/routes/users.controller';
import { DaislyBillingController } from '@gitroom/backend/api/routes/daisly-billing.controller';
import { DatabaseModule } from '@gitroom/nestjs-libraries/database/prisma/database.module';
import { DaislyBillingService } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/daisly-billing.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { OAuthRepository } from '@gitroom/nestjs-libraries/database/prisma/oauth/oauth.repository';
import { PaymentService } from '@gitroom/nestjs-libraries/services/payment/payment.service';
import { TrackService } from '@gitroom/nestjs-libraries/track/track.service';
import { createTestApp } from '@gitroom/testing/nest/create.test.app';
import { createOrgWithUser } from '@gitroom/testing/factories/organization.factory';
import {
  disconnectTestPrisma,
  resetDatabase,
  testPrisma,
} from '@gitroom/testing/prisma/test.database';

@Module({
  imports: [DatabaseModule],
  controllers: [UsersController, DaislyBillingController],
  providers: [
    DaislyBillingService,
    { provide: AuthService, useValue: {} },
    { provide: PaymentService, useValue: {} },
    { provide: TrackService, useValue: {} },
  ],
})
class AccountModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .forRoutes(UsersController, DaislyBillingController);
  }
}

describe('account isolation through authenticated routes', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app } = await createTestApp({
      imports: [AccountModule, DatabaseModule],
    }));
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterAll(async () => {
    await app?.close();
    await disconnectTestPrisma();
  });

  it('scopes profile, workspace, billing and media to the current account in both directions', async () => {
    const alice = await createOrgWithUser({ user: { name: 'Alice' } });
    const bob = await createOrgWithUser({ user: { name: 'Bob' } });
    for (const { organization, user } of [alice, bob]) {
      await testPrisma().daislyPayment.create({
        data: {
          organizationId: organization.id,
          reference: organization.id,
          email: user.email,
          amount: 100,
          currency: 'KES',
        },
      });
      await testPrisma().media.create({
        data: {
          organizationId: organization.id,
          id: organization.id,
          name: 'Avatar',
          path: '/avatar.png',
        },
      });
    }

    for (const [current, other] of [
      [alice, bob],
      [bob, alice],
    ]) {
      const { user, organization } = current;
      const token = issueAccountToken(user, 'session');
      const profile = await http()
        .get('/user/self')
        .set('auth', token)
        .expect(200);
      expect(profile.headers['cache-control']).toContain('no-store');
      expect(profile.body).toMatchObject({
        id: user.id,
        orgId: organization.id,
        email: user.email,
      });
      for (const key of ['password', 'agent', 'ip', 'inviteId', 'providerId']) {
        expect(profile.body).not.toHaveProperty(key);
      }
      const workspaces = await http()
        .get('/user/organizations')
        .set('auth', token)
        .expect(200);
      expect(workspaces.body.map((org: { id: string }) => org.id)).toEqual([
        organization.id,
      ]);
      const billing = await http()
        .get('/daisly-billing')
        .set('auth', token)
        .expect(200);
      expect(billing.body.payments).toEqual([
        expect.objectContaining({ reference: organization.id }),
      ]);
      await http().get('/daisly-billing/admin').set('auth', token).expect(403);
      await http()
        .get('/user/self')
        .set('auth', token)
        .set('showorg', other.organization.id)
        .expect(403);
      const change = await http()
        .post('/user/change-org')
        .set('auth', token)
        .send({ id: other.organization.id })
        .expect(400);
      expect(change.headers['set-cookie']).toBeUndefined();
      const update = (id: string) =>
        http()
          .post('/user/personal')
          .set('auth', token)
          .send({ fullname: user.name, picture: { id, path: '/avatar.png' } });
      await update(organization.id).expect(201);
      await update(other.organization.id).expect(400);
      const personal = await http()
        .get('/user/personal')
        .set('auth', token)
        .expect(200);
      expect(personal.body).toMatchObject({
        id: user.id,
        picture: { id: organization.id },
      });
    }
  });

  it('rejects stale tabs and cross-origin cookie writes before updating either profile', async () => {
    const first = await createOrgWithUser();
    const second = await createOrgWithUser();
    const submit = () =>
      http()
        .post('/user/personal')
        .set('Cookie', ['auth=' + second.token])
        .send({ fullname: 'New name' });
    await submit().set('Origin', 'https://other.invalid').expect(403);
    await submit()
      .set('Origin', process.env.FRONTEND_URL!)
      .set('x-daisly-context', first.user.id + ':' + first.organization.id)
      .expect('reload', 'true')
      .expect(409);
    expect(await testPrisma().user.count({ where: { name: 'New name' } })).toBe(
      0
    );
    await submit().set('Origin', process.env.FRONTEND_URL!).expect(201);
    const saved = await testPrisma().user.findFirstOrThrow({
      where: { name: 'New name' },
    });
    expect(saved.id).toBe(second.user.id);
  });

  it('checks roles with billing off and respects the selected workspace membership', async () => {
    const owner = await createOrgWithUser();
    const member = await createOrgWithUser();
    await testPrisma().userOrganization.create({
      data: {
        userId: member.user.id,
        organizationId: owner.organization.id,
        role: 'USER',
      },
    });
    const target = owner.organization.id;
    await http()
      .post('/user/change-org')
      .set('auth', member.token)
      .send({ id: target })
      .expect(200);
    await http()
      .post('/user/api-key/rotate')
      .set('auth', member.token)
      .set('showorg', target)
      .expect(403);
    const profile = await http()
      .get('/user/self')
      .set('auth', member.token)
      .set('showorg', target)
      .expect(200);
    expect(profile.body).toMatchObject({ role: 'USER', publicApi: '' });
    await http()
      .post('/daisly-billing/checkout')
      .set('auth', member.token)
      .set('showorg', target)
      .expect(403);
    await http()
      .post('/user/api-key/rotate')
      .set('auth', owner.token)
      .expect(201);
  });

  it('commits only one membership for simultaneous uses of the same invitation', async () => {
    const owner = await createOrgWithUser();
    const first = await createOrgWithUser();
    const second = await createOrgWithUser();
    const service = app.get(OrganizationService);
    const accept = (userId: string) =>
      service.addUserToOrg(userId, 'invite', owner.organization.id, 'USER');
    const results = await Promise.all([
      accept(first.user.id),
      accept(second.user.id),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(
      await testPrisma().userOrganization.count({
        where: { organizationId: owner.organization.id, role: 'USER' },
      })
    ).toBe(1);
  });

  it('reserves platform API access for active administrators in dedicated workspaces', async () => {
    const service = app.get(OrganizationService);
    const admin = await createOrgWithUser({ user: { isSuperAdmin: true } });
    const orgId = admin.organization.id;
    expect(await service.canUseSuperAdminApi(orgId)).toBe(true);
    await testPrisma().userOrganization.update({
      where: { id: admin.membershipId }, data: { role: 'USER' },
    });
    expect(await service.canUseSuperAdminApi(orgId)).toBe(false);
  });

  it('stops delegated access after membership is disabled', async () => {
    const account = await createOrgWithUser();
    const admin = await createOrgWithUser({ user: { isSuperAdmin: true } });
    const oauth = app.get(OAuthRepository);
    const client = await testPrisma().oAuthApp.create({
      data: {
        name: 'Test client',
        clientId: 'local',
        redirectUrl: 'https://example.test',
      },
    });
    await testPrisma().oAuthAuthorization.create({
      data: {
        oauthAppId: client.id,
        organizationId: account.organization.id,
        userId: account.user.id,
        accessToken: 'test-token',
      },
    });
    expect(await oauth.findByAccessToken('test-token')).toBeTruthy();
    await testPrisma().userOrganization.update({
      where: { id: account.membershipId },
      data: { disabled: true },
    });
    expect(await oauth.findByAccessToken('test-token')).toBeNull();
    await http()
      .get('/user/self')
      .set('auth', admin.token)
      .set('impersonate', account.membershipId)
      .expect(403);
    await http().get('/user/self').set('auth', account.token).expect(401);
  });
});
