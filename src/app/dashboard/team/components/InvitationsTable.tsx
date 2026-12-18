'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export interface Invitation {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'expired';
  createdAt?: string;
}

interface InvitationsTableProps {
  invitations: Invitation[];
  onResent?: (id: string) => void;
}

export default function InvitationsTable({ invitations, onResent }: InvitationsTableProps) {
  const [resendingId, setResendingId] = useState<string | null>(null);

  const handleResend = async (invitation: Invitation) => {
    setResendingId(invitation.id);
    try {
      const res = await fetch(`/merchants/team/invitations/${invitation.id}/resend`, {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Failed to resend invitation');
      }
      toast.success(`Invitation resent to ${invitation.email}`);
      onResent?.(invitation.id);
    } catch {
      toast.error('Could not resend invitation. Please try again.');
    } finally {
      setResendingId(null);
    }
  };

  if (!invitations.length) {
    return <p className="text-sm text-muted-foreground">No invitations yet.</p>;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left">
          <th className="py-2 pr-4 font-medium">Email</th>
          <th className="py-2 pr-4 font-medium">Status</th>
          <th className="py-2 pr-4 font-medium">Sent</th>
          <th className="py-2 font-medium">Actions</th>
        </tr>
      </thead>
      <tbody>
        {invitations.map((invitation) => (
          <tr key={invitation.id} className="border-b last:border-0">
            <td className="py-2 pr-4">{invitation.email}</td>
            <td className="py-2 pr-4 capitalize">{invitation.status}</td>
            <td className="py-2 pr-4">
              {invitation.createdAt ? new Date(invitation.createdAt).toLocaleDateString() : '—'}
            </td>
            <td className="py-2">
              {invitation.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => handleResend(invitation)}
                  disabled={resendingId === invitation.id}
                  className="rounded border px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-50"
                >
                  {resendingId === invitation.id ? 'Resending…' : 'Resend'}
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
