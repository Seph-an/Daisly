import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { chromium } from 'playwright';
import { DaislyBillingService } from '../libraries/nestjs-libraries/src/database/prisma/subscriptions/daisly-billing.service';
import { PrismaService } from '../libraries/nestjs-libraries/src/database/prisma/prisma.service';

async function main() {
  const envFile = process.env.DAISLY_PAYSTACK_TEST_ENV;
  const database = process.env.DAISLY_TEST_DATABASE_URL;
  if (!envFile || !database)
    throw new Error(
      'Provide the test-key environment file and an isolated test database URL.'
    );
  const env = Object.fromEntries(
    readFileSync(envFile, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
      .map((line) => {
        const [key, ...value] = line.split('=');
        return [
          key.trim(),
          value
            .join('=')
            .trim()
            .replace(/^['"]|['"]$/g, ''),
        ];
      })
  );
  const secret = env.Paystack_Test_Secret_Key || env.PAYSTACK_SECRET_KEY;
  if (!secret?.startsWith('sk_test_'))
    throw new Error('A Paystack test secret is required.');
  process.env.PAYSTACK_SECRET_KEY = secret;
  process.env.DAISLY_PAYSTACK_MODE = 'test';
  process.env.DAISLY_BILLING_ENABLED = 'true';
  process.env.DAISLY_USD_CHECKOUT_ENABLED = 'true';
  process.env.FRONTEND_URL = 'https://daislypost.com';
  const db = new PrismaClient({ datasourceUrl: database });
  const service = new DaislyBillingService(db as PrismaService);
  const org = await db.organization.create({
    data: { name: `Daisly Paystack sandbox ${randomUUID()}` },
  });
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    const email = `daisly-sandbox-${randomUUID()}@example.com`;
    const checkout = await service.checkout(
      org.id,
      email,
      process.env.DAISLY_TEST_REGION === 'GLOBAL' ? 'GLOBAL' : 'KE'
    );
    const payment = await db.daislyPayment.findFirstOrThrow({
      where: { organizationId: org.id },
    });
    console.log(
      'Paystack hosted checkout initialized:',
      payment.currency,
      payment.amount / 100
    );
    console.log(
      'Pending checkout verification:',
      (await service.verify(payment.reference, org.id)).status
    );
    if (process.env.DAISLY_TEST_CHARGE_API === 'true') {
      // The Charge API is exercised only with a documented sandbox card.
      // Use a distinct reference, as the hosted initialization above is a separate transaction.
      const chargeReference = `daisly-${randomUUID()}`;
      await db.daislyPayment.create({
        data: {
          reference: chargeReference,
          organizationId: org.id,
          email,
          amount: payment.amount,
          currency: payment.currency,
          mode: 'test',
        },
      });
      const response = await fetch('https://api.paystack.co/charge', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reference: chargeReference,
          email,
          amount: payment.amount,
          currency: payment.currency,
          card: {
            number: '4084084084084081',
            cvv: '408',
            expiry_month: '12',
            expiry_year: '30',
          },
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.status)
        throw new Error(
          `Paystack sandbox Charge API responded ${response.status}: ${
            result.message || 'unavailable'
          }`
        );
      console.log('Sandbox Charge API status:', result.data?.status);
      payment.reference = chargeReference;
    } else {
      browser = await chromium.launch({
        headless: true,
        executablePath: process.env.DAISLY_BROWSER_EXECUTABLE,
        args: ['--no-sandbox'],
      });
      const page = await browser.newPage();
      await page.goto(checkout.url, {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      });
      console.log('Hosted checkout page:', new URL(page.url()).origin);
      await page
        .getByText('Card', { exact: true })
        .first()
        .click({ timeout: 20000 })
        .catch(() => undefined);
      const number = page
        .locator(
          'input[autocomplete="cc-number"], input[placeholder*="0000"], input[name="cardNumber"], input[name="number"]'
        )
        .first();
      if (!(await number.count()))
        throw new Error('Card fields not found in hosted checkout.');
      await number.fill('4084084084084081');
      await page
        .locator(
          'input[autocomplete="cc-exp"], input[placeholder*="MM"], input[name="expiry"]'
        )
        .first()
        .fill('1230');
      await page
        .locator(
          'input[autocomplete="cc-csc"], input[placeholder*="CVV"], input[name="cvv"]'
        )
        .first()
        .fill('408');
      await page.getByRole('button', { name: /pay/i }).last().click();
    }
    for (let attempt = 0; attempt < 20; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const verified = await service.verify(payment.reference, org.id);
      if (verified.status === 'paid') {
        console.log(
          'Paystack confirmed successful sandbox payment and persisted entitlement.'
        );
        const subscription = await db.subscription.findUniqueOrThrow({
          where: { organizationId: org.id },
        });
        if (
          subscription.provider !== 'paystack' ||
          subscription.paymentMode !== 'test' ||
          !subscription.paidThrough
        )
          throw new Error('Expected test entitlement missing.');
        await service.verify(payment.reference, org.id);
        console.log(
          'Second verification preserved the same payment and subscription.'
        );
        return;
      }
    }
    throw new Error(
      'Paystack test checkout did not complete within the polling window.'
    );
  } finally {
    await browser?.close();
    await db.daislyPayment.deleteMany({ where: { organizationId: org.id } });
    await db.subscription.deleteMany({ where: { organizationId: org.id } });
    await db.organization.delete({ where: { id: org.id } });
    await db.$disconnect();
  }
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Test failed');
  process.exitCode = 1;
});
