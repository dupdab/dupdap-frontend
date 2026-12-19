import Image from "next/image";
import { notFound } from "next/navigation";
import { getPayment } from "@/lib/payments";
import { formatCurrency } from "@/lib/format";
import { PaymentStatus } from "@/components/PaymentStatus";

export default async function PayPage({ params }: { params: { id: string } }) {
  const payment = await getPayment(params.id);

  if (!payment) {
    notFound();
  }

  const merchant = payment.merchant;
  const logoUrl = merchant?.logoUrl ?? "/images/merchant-logo-placeholder.png";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-10">
      <header className="flex items-center gap-3">
        <Image
          src={logoUrl}
          alt={merchant?.name ? `${merchant.name} logo` : "Merchant logo"}
          width={48}
          height={48}
          sizes="48px"
          className="h-12 w-12 rounded-full object-cover"
        />
        <div>
          <h1 className="text-lg font-semibold">{merchant?.name ?? "Merchant"}</h1>
          {merchant?.description ? (
            <p className="text-sm text-muted-foreground">{merchant.description}</p>
          ) : null}
        </div>
      </header>

      <section className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Amount</p>
        <p className="text-2xl font-bold">{formatCurrency(payment.amount, payment.currency)}</p>
      </section>

      <PaymentStatus status={payment.status} />
    </main>
  );
}
