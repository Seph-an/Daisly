# Daisly billing operations

Daisly offers a three-day card-free trial with three channels and 30 scheduled posts. Paid workspace access lasts 30 days per confirmed payment and includes 10 channels, shared team access and the existing Team plan features. Renewal is user-initiated through Paystack hosted checkout, including supported local payment channels. No automatic charge is initiated. Early payments extend the remaining entitlement.

## Regional prices

Launch checkout uses KES 1,500 everywhere. The USD 14 price for customers outside Kenya is recorded for activation once the merchant supports USD. The global superadmin can edit both prices at `/billing/admin`. The database stores minor units and an audit record of each change. An initialized checkout keeps its original amount and currency, and a new checkout uses the current server-side price. A workspace's region is fixed at its initial checkout, and all checkouts remain in KES while USD is disabled. Country detection uses a bundled, public-domain subset of the ip-location-db user-country dataset (IPv4 and IPv6); source and checksums are recorded in the JSON file. For a refreshed dataset, extract only KE ranges from the latest user-country releases; no client IP is sent to a geolocation service.

## Rollout

- `DAISLY_BILLING_ENABLED=true` switches on billing and trial enforcement for all workspaces. Set `DAISLY_BILLING_START_AT` once to the UTC launch timestamp to give existing workspaces the same three-day transition; keep that timestamp fixed.
- `DAISLY_PAYSTACK_MODE=test` accepts only a Paystack test key. With global billing disabled, `DAISLY_PAYSTACK_TEST_ORG_ID` enables billing only for the selected QA workspace. `DAISLY_PAYSTACK_TEST_REGION=KE` is an optional QA-only region override.
- `PAYSTACK_SECRET_KEY` is a runtime secret, stored outside Git. Set `DAISLY_PAYSTACK_MODE=live` with a live secret before enabling global billing. Test payments cannot grant live entitlements.
- Enable international payments and USD currency in the Paystack merchant account before setting `DAISLY_USD_CHECKOUT_ENABLED=true`. The pricing page and admin controls support USD independently.
- `DAISLY_SUPERADMIN_USER_ID` identifies the existing activated account to provision during service startup. Use its database ID, not an email address. Global superadmins can grant/revoke read-only billing viewer access from `/billing/admin`; delegated viewers cannot change prices or permissions.
- Webhook URL: `https://daislypost.com/api/daisly-payment/webhook`. Subscribe to `charge.success` and `refund.processed` in each Paystack mode. Checkout sets the callback to `/billing?paystack_reference=<reference>` automatically. The webhook verifies the raw HMAC-SHA512 signature before processing. Verification independently checks reference, amount, currency, customer and provider status. The ledger and entitlement update atomically, and full refunds remove the corresponding entitlement. Partial refunds are recorded for operational review.

## Test and release

GitHub Actions runs the targeted unit and database tests before building and publishing an immutable GHCR image. The staging-release compose commit triggers the Coolify deployment. Use the site served at `https://daislypost.com` to verify the signup field, workspace name, subscription view and billing administration.

The `tools/daisly-paystack-smoke.ts` sandbox utility requires `DAISLY_PAYSTACK_TEST_ENV` pointing to an ignored local secret file, and `DAISLY_TEST_DATABASE_URL` pointing to a dedicated test database. It rejects live keys. `DAISLY_TEST_CHARGE_API=true` tests actual Paystack sandbox fulfillment using only Paystack's documented non-monetary test card; otherwise it attempts browser-hosted checkout. `DAISLY_TEST_REGION=GLOBAL` tests USD; the default is Kenya.
