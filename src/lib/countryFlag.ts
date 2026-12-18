/**
 * Convert an ISO 3166-1 alpha-2 country code into its Unicode regional
 * indicator flag emoji (e.g. "NG" -> "🇳🇬").
 *
 * Returns the uppercased country code as a fallback when the input is not a
 * valid two-letter code or when flag emoji rendering is unsupported.
 */
export function countryFlag(countryCode?: string | null): string {
  if (!countryCode) return "";

  const code = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return code;

  if (!supportsFlagEmoji()) return code;

  const REGIONAL_INDICATOR_A = 0x1f1e6;
  const CHAR_CODE_A = 65;

  return String.fromCodePoint(
    REGIONAL_INDICATOR_A + (code.charCodeAt(0) - CHAR_CODE_A),
    REGIONAL_INDICATOR_A + (code.charCodeAt(1) - CHAR_CODE_A),
  );
}

/**
 * Best-effort detection of whether the current environment can render flag
 * emoji. Falls back to false in non-browser or non-supporting environments so
 * callers can display the plain country code instead.
 */
export function supportsFlagEmoji(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent || "";
  // Windows does not render regional indicator flag emoji in most browsers.
  if (/Windows/i.test(ua)) return false;

  return true;
}

/**
 * Format a country for display: flag emoji followed by the country name when
 * available, otherwise the country code. Falls back to the code when emoji
 * rendering is unsupported.
 */
export function formatCountryWithFlag(
  countryCode?: string | null,
  countryName?: string | null,
): string {
  const code = countryCode?.trim().toUpperCase() ?? "";
  const name = countryName?.trim() || code;
  if (!code) return name;

  const flag = countryFlag(code);
  if (!flag || flag === code) return name;

  return `${flag} ${name}`;
}
