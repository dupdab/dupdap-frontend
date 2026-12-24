const MAX_EMAIL_LENGTH = 30;

/** Truncates an email to 30 chars with an ellipsis; full value goes in the tooltip (#945). */
export function truncateEmail(email: string): string {
  return email.length > MAX_EMAIL_LENGTH
    ? `${email.slice(0, MAX_EMAIL_LENGTH)}…`
    : email;
}

export function CustomerEmailCell({ email }: { email?: string | null }) {
  if (!email) return <span className="text-sm text-gray-400">—</span>;
  return (
    <span
      className="text-sm text-gray-500"
      title={email}
      data-testid="customer-email"
    >
      {truncateEmail(email)}
    </span>
  );
}
