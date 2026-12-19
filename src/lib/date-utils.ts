/**
 * Parse a user-typed date string in DD/MM/YYYY format.
 * Returns a Date at local midnight if valid, or null if the input is not a
 * real calendar date in the expected format.
 */
export function parseDateInput(value: string): Date | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  // Reject dates that roll over (e.g. 31/02/2024 -> 02/03/2024).
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Format a Date as DD/MM/YYYY for display in the date input field.
 */
export function formatDateInput(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}
