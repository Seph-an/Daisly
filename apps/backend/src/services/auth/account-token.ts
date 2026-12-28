import { createHmac } from 'node:crypto';
import type { User } from '@prisma/client';
import type { JwtPayload } from 'jsonwebtoken';
import { AuthService } from '@gitroom/helpers/auth/auth.service';

type Purpose = 'session' | 'activation' | 'password-reset';
const lifetime = {
  session: 365 * 86400,
  activation: 2 * 86400,
  'password-reset': 20 * 60,
};

// Bind sessions and recovery links to the login that issued them. The password
// hash itself must never be embedded in a client-readable token.
function credentialVersion(user: User) {
  return createHmac('sha256', process.env.JWT_SECRET!)
    .update(
      JSON.stringify([
        'account',
        user.id,
        user.email,
        user.providerName,
        user.providerId,
        user.password,
      ])
    )
    .digest('base64url');
}

export function issueAccountToken(user: User, purpose: Purpose) {
  return AuthService.signJWT({
    purpose,
    id: user.id,
    email: user.email,
    providerName: user.providerName,
    activated: user.activated,
    version: credentialVersion(user),
    exp: Math.floor(Date.now() / 1000) + lifetime[purpose],
  });
}

export function matchesAccountToken(
  payload: JwtPayload,
  user: User,
  purpose: Purpose
) {
  return (
    payload.id === user.id &&
    payload.email === user.email &&
    payload.purpose === purpose &&
    typeof payload.exp === 'number' &&
    payload.version === credentialVersion(user)
  );
}

export function matchesSession(payload: JwtPayload, user: User) {
  if (payload.purpose !== undefined)
    return matchesAccountToken(payload, user, 'session');
  // Sessions issued before purpose-specific tokens contained the activated user row.
  return (
    payload.activated === true &&
    payload.id === user.id &&
    payload.email === user.email &&
    payload.providerName === user.providerName &&
    typeof payload.iat === 'number' &&
    payload.iat + lifetime.session > Date.now() / 1000
  );
}
