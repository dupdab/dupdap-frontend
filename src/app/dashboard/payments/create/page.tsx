import { redirect } from 'next/navigation';

export default function CreatePaymentPage() {
  redirect('/dashboard/payments/new');
}
