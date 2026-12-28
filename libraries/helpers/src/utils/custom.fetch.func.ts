export function accountHeaders(account?: { id: string; orgId: string }) {
  if (!account?.id || !account.orgId) return undefined;
  return { 'x-daisly-context': `${account.id}:${account.orgId}` };
}

export interface Params {
  baseUrl: string;
  bindAccount?: boolean;
  beforeRequest?: (url: string, options: RequestInit) => Promise<RequestInit>;
  afterRequest?: (
    url: string,
    options: RequestInit,
    response: Response
  ) => Promise<boolean>;
}
export const customFetch = (
  params: Params,
  auth?: string,
  showorg?: string,
  secured: boolean = true
) => {
  // Each browser fetch provider belongs to one open tab. Keep server fetches stateless.
  let context: ReturnType<typeof accountHeaders>;
  return async function newFetch(url: string, options: RequestInit = {}) {
    const loggedAuth =
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/provider/')
        ? new URL(window.location.href).searchParams.get('loggedAuth')
        : null;
    const newRequestObject = await params.beforeRequest?.(url, options);
    const cookies =
      typeof document === 'undefined' || loggedAuth
        ? []
        : document.cookie.split(';').map((value) => value.trim());
    const readCookie = (key: string) =>
      cookies
        .find((value) => value.startsWith(key + '='))
        ?.slice(key.length + 1);
    const authNonSecuredCookie = readCookie('auth');
    const authNonSecuredOrg = readCookie('showorg');
    const authNonSecuredImpersonate = readCookie('impersonate');

    const fetchRequest = await fetch(params.baseUrl + url, {
      ...(secured ? { credentials: 'include' } : {}),
      ...(newRequestObject || options),
      ...(loggedAuth ? { credentials: 'omit' } : {}),
      headers: {
        ...(showorg
          ? { showorg }
          : authNonSecuredOrg
          ? { showorg: authNonSecuredOrg }
          : {}),
        ...(options.body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
        Accept: 'application/json',
        ...(loggedAuth ? { auth: loggedAuth } : {}),
        ...(newRequestObject || options).headers,
        ...context,
        ...(auth
          ? { auth }
          : authNonSecuredCookie
          ? { auth: authNonSecuredCookie }
          : {}),
        ...(authNonSecuredImpersonate
          ? { impersonate: authNonSecuredImpersonate }
          : {}),
      },
      // @ts-ignore
      ...(!options.next && options.cache !== 'force-cache'
        ? { cache: options.cache || 'no-store' }
        : {}),
    });

    if (
      params.bindAccount &&
      !context &&
      url === '/user/self' &&
      fetchRequest.ok &&
      typeof window !== 'undefined'
    ) {
      context = accountHeaders(await fetchRequest.clone().json());
    }

    if (
      !params?.afterRequest ||
      (await params?.afterRequest?.(url, options, fetchRequest))
    ) {
      return fetchRequest;
    }

    // @ts-ignore
    return new Promise((res) => {}) as Response;
  };
};

export const fetchBackend = customFetch({
  get baseUrl() {
    return process.env.BACKEND_URL!;
  },
});
