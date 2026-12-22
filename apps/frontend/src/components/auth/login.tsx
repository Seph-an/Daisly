'use client';

import { useForm, SubmitHandler, FormProvider } from 'react-hook-form';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import Link from 'next/link';
import { EyeIcon } from '@gitroom/frontend/components/ui/icons';
import styles from './auth.module.css';
import { useMemo, useState } from 'react';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { LoginUserDto } from '@gitroom/nestjs-libraries/dtos/auth/login.user.dto';
import { GithubProvider } from '@gitroom/frontend/components/auth/providers/github.provider';
import { OauthProvider } from '@gitroom/frontend/components/auth/providers/oauth.provider';
import { GoogleProvider } from '@gitroom/frontend/components/auth/providers/google.provider';
import { AppleProvider } from '@gitroom/frontend/components/auth/providers/apple.provider';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { FarcasterProvider } from '@gitroom/frontend/components/auth/providers/farcaster.provider';
import WalletProvider from '@gitroom/frontend/components/auth/providers/wallet.provider';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
type Inputs = {
  email: string;
  password: string;
  providerToken: '';
  provider: 'LOCAL';
};
export function Login() {
  const t = useT();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notActivated, setNotActivated] = useState(false);
  const {
    isGeneral,
    neynarClientId,
    appleClientId,
    billingEnabled,
    genericOauth,
  } = useVariables();
  const resolver = useMemo(() => {
    return classValidatorResolver(LoginUserDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
    defaultValues: {
      providerToken: '',
      provider: 'LOCAL',
    },
  });
  const fetchData = useFetch();
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    setNotActivated(false);
    try {
      const login = await fetchData('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ ...data, provider: 'LOCAL' }),
      });
      if (login.ok) return;
      if (
        login.status === 400 &&
        (await login.text()) === 'User is not activated'
      ) {
        setNotActivated(true);
      } else {
        form.setError('root', {
          message: t(
            'login_failed_retry',
            'Sign-in failed. Check your email and password and try again.',
          ),
        });
      }
    } catch {
      form.setError('root', {
        message: t(
          'login_network_error',
          'Unable to connect. Please try again.',
        ),
      });
    }
    setLoading(false);
  };
  const { errors } = form.formState;
  return (
    <FormProvider {...form}>
      <form
        className={styles.login}
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <h1>{t('daisely_welcome', 'Welcome back')}</h1>
        <p>
          {t('daisely_login_intro', 'Sign in to your DaiselyPost workspace.')}
        </p>
        <label htmlFor="login-email">{t('label_email', 'Email')}</label>
        <input
          id="login-email"
          {...form.register('email')}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <small role="alert" id="email-error">
            {errors.email.message}
          </small>
        )}
        <div className={styles.passwordLabel}>
          <label htmlFor="login-password">
            {t('label_password', 'Password')}
          </label>
          <Link href="/auth/forgot">
            {t('forgot_password', 'Forgot password')}
          </Link>
        </div>
        <div className={styles.password}>
          <input
            id="login-password"
            {...form.register('password')}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder={t('daisely_password', 'Enter your password')}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
          />
          <button
            type="button"
            aria-label={
              showPassword
                ? t('hide_password', 'Hide password')
                : t('show_password', 'Show password')
            }
            onClick={() => setShowPassword(!showPassword)}
          >
            <EyeIcon />
          </button>
        </div>
        {errors.password && (
          <small role="alert" id="password-error">
            {errors.password.message}
          </small>
        )}
        {errors.root && <small role="alert">{errors.root.message}</small>}
        {notActivated && (
          <div className={styles.notice} role="alert">
            {t(
              'account_not_activated',
              'Check your email for your activation link.',
            )}{' '}
            <Link href="/auth/activate">
              {t('resend_activation_email', 'Resend activation email')}
            </Link>
          </div>
        )}
        <button className={styles.submit} type="submit" disabled={loading}>
          {loading
            ? t('daisely_signing_in', 'Signing in…')
            : t('sign_in_1', 'Sign in')}
          {!loading && <span aria-hidden="true">→</span>}
        </button>
        <div className={styles.divider}>{t('or', 'or')}</div>
        <div className={styles.providers}>
          {isGeneral && genericOauth ? (
            <OauthProvider />
          ) : !isGeneral ? (
            <GithubProvider />
          ) : (
            <div className="gap-[8px] flex">
              <GoogleProvider
                fullLabel={!appleClientId && !neynarClientId && !billingEnabled}
              />
              {!!appleClientId && <AppleProvider />}
              {!!neynarClientId && <FarcasterProvider />}
              {billingEnabled && <WalletProvider />}
            </div>
          )}
        </div>
        <footer>
          {t('don_t_have_an_account', "Don't have an account?")}{' '}
          <Link href="/auth">{t('sign_up', 'Sign up')}</Link>
        </footer>
      </form>
    </FormProvider>
  );
}
