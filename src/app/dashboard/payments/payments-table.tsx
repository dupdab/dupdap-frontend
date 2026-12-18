"use client";

import { useState } from "react";
import Link from "next/link";

export interface PaymentRow {
  id: string;
  reference: string;
  amount: string;
  status: string;
  date?: string;
  method?: string;
  customer?: string;
  [key: string]: unknown;
}

interface PaymentsTableProps {
  payments: PaymentRow[];
  detailHref?: (payment: PaymentRow) => string;
}

export default function PaymentsTable({
  payments,
  detailHref,
}: PaymentsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getDetailHref = (payment: PaymentRow) =>
    detailHref ? detailHref(payment) : `/dashboard/payments/${payment.id}`;

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
            <th className="px-3 py-2">Reference</th>
            <th className="px-3 py-2">Amount</th>
            <th className="px-3 py-2">Status</th>
            <th className="hidden px-3 py-2 md:table-cell">Date</th>
            <th className="hidden px-3 py-2 md:table-cell">Method</th>
            <th className="hidden px-3 py-2 md:table-cell">Customer</th>
            <th className="hidden px-3 py-2 md:table-cell">Details</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => {
            const isExpanded = expandedId === payment.id;
            return (
              <PaymentRowFragment
                key={payment.id}
                payment={payment}
                isExpanded={isExpanded}
                onToggle={() =>
                  setExpandedId(isExpanded ? null : payment.id)
                }
                detailHref={getDetailHref(payment)}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PaymentRowFragment({
  payment,
  isExpanded,
  onToggle,
  detailHref,
}: {
  payment: PaymentRow;
  isExpanded: boolean;
  onToggle: () => void;
  detailHref: string;
}) {
  return (
    <>
      <tr className="border-b border-gray-100">
        <td className="px-3 py-2 font-medium">{payment.reference}</td>
        <td className="px-3 py-2">{payment.amount}</td>
        <td className="px-3 py-2">{payment.status}</td>
        <td className="hidden px-3 py-2 md:table-cell">{payment.date ?? "—"}</td>
        <td className="hidden px-3 py-2 md:table-cell">
          {payment.method ?? "—"}
        </td>
        <td className="hidden px-3 py-2 md:table-cell">
          {payment.customer ?? "—"}
        </td>
        <td className="hidden px-3 py-2 md:table-cell">
          <Link href={detailHref} className="text-blue-600 hover:underline">
            View
          </Link>
        </td>
      </tr>
      <tr className="md:hidden">
        <td colSpan={3} className="px-3 pb-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isExpanded}
            className="text-xs text-blue-600 hover:underline"
          >
            {isExpanded ? "Tap to collapse" : "Tap to expand"}
          </button>
          {isExpanded && (
            <div className="mt-2 space-y-1 rounded bg-gray-50 p-2 text-xs text-gray-700">
              <div>
                <span className="font-medium">Date:</span>{" "}
                {payment.date ?? "—"}
              </div>
              <div>
                <span className="font-medium">Method:</span>{" "}
                {payment.method ?? "—"}
              </div>
              <div>
                <span className="font-medium">Customer:</span>{" "}
                {payment.customer ?? "—"}
              </div>
              <Link
                href={detailHref}
                className="inline-block text-blue-600 hover:underline"
              >
                View details
              </Link>
            </div>
          )}
        </td>
      </tr>
    </>
  );
}
