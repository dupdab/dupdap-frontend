export interface PaymentExportFilters {
  status?: string;
  search?: string;
  from?: string;
  to?: string;
  [key: string]: string | undefined;
}

function buildExportQuery(filters: PaymentExportFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

/**
 * Requests a CSV export of the payments list from the backend.
 * Respects the currently applied filters by forwarding them as query params.
 */
export async function exportPaymentsCsv(
  filters: PaymentExportFilters = {},
  signal?: AbortSignal
): Promise<Blob> {
  const response = await fetch(`/payments/export${buildExportQuery(filters)}`, {
    method: 'GET',
    headers: {
      Accept: 'text/csv',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to export payments (${response.status})`);
  }

  return response.blob();
}

/**
 * Triggers a browser download for the given CSV blob.
 */
export function triggerCsvDownload(blob: Blob, filename = 'payments.csv'): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
