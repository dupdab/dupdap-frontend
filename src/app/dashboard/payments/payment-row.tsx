"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";

export interface PaymentRowData {
  id: string;
  reference: string;
  amount: string;
  status: string;
  createdAt?: string;
  method?: string;
  customer?: string;
  netAmount?: string;
}

interface PaymentRowProps {
  payment: PaymentRowData;
}

export function PaymentRow({ payment }: PaymentRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr className="border-b border-gray-100">
        <td className="px-4 py-3 text-sm font-medium text-gray-900">
          {payment.reference}
        </td>
        <td className="px-4 py-3 text-sm text-gray-900">{payment.amount}</td>
        <td className="px-4 py-3 text-sm">
          <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
            {payment.status}
          </span>
        </td>
        <td className="hidden px-4 py-3 text-sm text-gray-600 md:table-cell">
          {payment.createdAt ? (
            <span title={new Date(payment.createdAt).toISOString()}>
              {format(new Date(payment.createdAt), 'dd MMM yyyy HH:mm')}
            </span>
          ) : (
            "—"
          )}
        </td>
        <td className="hidden px-4 py-3 text-sm text-gray-600 md:table-cell">
          {payment.method ?? "—"}
        </td>
        <td className="hidden px-4 py-3 text-sm text-gray-600 md:table-cell">
          {payment.customer ?? "—"}
        </td>
        <td className="hidden px-4 py-3 text-sm text-gray-600 md:table-cell">
          {payment.netAmount ?? "—"}
        </td>
        <td className="px-4 py-3 text-right text-sm md:hidden">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            {expanded ? "Hide" : "Tap to expand"}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-gray-50 md:hidden">
          <td colSpan={4} className="px-4 py-3 text-sm text-gray-600">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <dt className="text-xs text-gray-500">Date</dt>
                <dd>
                  {payment.createdAt ? (
                    <span title={new Date(payment.createdAt).toISOString()}>
                      {format(new Date(payment.createdAt), 'dd MMM yyyy HH:mm')}
                    </span>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Method</dt>
                <dd>{payment.method ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Customer</dt>
                <dd>{payment.customer ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Net amount</dt>
                <dd>{payment.netAmount ?? "—"}</dd>
              </div>
            </dl>
            <Link
              href={`/dashboard/payments/${payment.id}`}
              className="mt-3 inline-block text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View payment details
            </Link>
          </td>
        </tr>
      )}
    </>
  );
}

export default PaymentRow;
