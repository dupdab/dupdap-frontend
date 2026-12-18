import React from 'react';

interface HeaderProps {
  merchantName?: string;
  countryCode?: string;
  countryName?: string;
}

/**
 * Convert an ISO 3166-1 alpha-2 country code into its Unicode regional
 * indicator flag emoji (e.g. "NG" -> "🇳🇬"). Returns null when the code is
 * not a valid two-letter code.
 */
export function countryCodeToFlag(countryCode?: string): string | null {
  if (!countryCode) return null;
  const code = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  const base = 0x1f1e6;
  const first = code.charCodeAt(0) - 65 + base;
  const second = code.charCodeAt(1) - 65 + base;
  return String.fromCodePoint(first, second);
}

/**
 * Render a country flag emoji next to the country name. Falls back to the
 * country code when the emoji cannot be generated/rendered.
 */
export function CountryFlag({
  countryCode,
  countryName,
}: {
  countryCode?: string;
  countryName?: string;
}) {
  const flag = countryCodeToFlag(countryCode);
  const label = countryName || countryCode;
  if (!label) return null;

  return (
    <span className="inline-flex items-center gap-1" title={label}>
      {flag ? (
        <span aria-hidden="true">{flag}</span>
      ) : (
        <span aria-hidden="true">{countryCode?.toUpperCase()}</span>
      )}
      <span>{label}</span>
    </span>
  );
}

export default function Header({
  merchantName,
  countryCode,
  countryName,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-4 py-3">
      <div className="flex items-center gap-2">
        {merchantName && <span className="font-semibold">{merchantName}</span>}
        <CountryFlag countryCode={countryCode} countryName={countryName} />
      </div>
    </header>
  );
}
