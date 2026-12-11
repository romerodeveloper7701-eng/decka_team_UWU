const MAX_IMAGE_SRC_LENGTH = 500;
const SAFE_ASSET_PATH_REGEX = /^\/assets\/[a-zA-Z0-9._-]+$/;
const FORBIDDEN_URL_CHARS_REGEX = /[\s<>"'\\\x00-\x1f\x7f]/;

export function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IMAGE_SRC_LENGTH) {
    return false;
  }

  if (FORBIDDEN_URL_CHARS_REGEX.test(trimmed)) {
    return false;
  }

  if (trimmed.startsWith('/assets/')) {
    return (
      SAFE_ASSET_PATH_REGEX.test(trimmed) &&
      !trimmed.includes('..') &&
      !trimmed.includes('//')
    );
  }

  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return (
        parsed.protocol === 'https:' &&
        parsed.hostname.length > 0 &&
        parsed.username.length === 0 &&
        parsed.password.length === 0
      );
    } catch {
      return false;
    }
  }

  return false;
}

export function sanitizeImageSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return isSafeImageSrc(trimmed) ? trimmed : undefined;
}
