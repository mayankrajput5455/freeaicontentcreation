import { defineMiddleware } from 'astro:middleware';
import { getAuthenticatedUsername } from './lib/auth';

const PROTECTED_TOOL_PREFIXES = [
  '/scripts',
  '/titles',
  '/descriptions',
  '/thumbnails',
];

function isProtectedToolPath(pathname: string): boolean {
  return PROTECTED_TOOL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search, searchParams } = context.url;

  if (isProtectedToolPath(pathname)) {
    const username = getAuthenticatedUsername(context.cookies);
    if (!username) {
      const authMode = searchParams.get('signup') === '1' ? 'signup' : 'login';
      const cleanParams = new URLSearchParams(searchParams);
      cleanParams.delete('signup');
      const cleanSearch = cleanParams.toString() ? `?${cleanParams.toString()}` : '';
      const nextTarget = `${pathname}${cleanSearch}`;
      return context.redirect(
        `/?auth=${authMode}&next=${encodeURIComponent(nextTarget)}`,
        302
      );
    }
  }

  return next();
});
