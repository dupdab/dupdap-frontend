'use client';

import { useEffect, useState } from 'react';

import ConfirmDialog from '@/components/ConfirmDialog';
import { getErrorMessage } from '@/lib/errors';
import { useAuthStore } from '@/lib/store';
import toast from '@/lib/toast';

type TeamRole = 'OWNER' | 'DEVELOPER' | 'VIEWER';

interface TeamMember {
  id: string;
  email: string;
  name?: string;
  role: TeamRole;
  status?: 'active' | 'pending';
}

const ROLES: TeamRole[] = ['OWNER', 'DEVELOPER', 'VIEWER'];

function normalizeMember(raw: Record<string, unknown>): TeamMember {
  return {
    id: String(raw.id ?? raw.userId ?? raw.email ?? ''),
    email: String(raw.email ?? ''),
    name: typeof raw.name === 'string' ? raw.name : undefined,
    role: String(raw.role ?? 'VIEWER').toUpperCase() as TeamRole,
    status:
      raw.status === 'pending' || raw.status === 'active'
        ? raw.status
        : undefined,
  };
}

export default function TeamSettingsPage() {
  const merchant = useAuthStore((s) => s.merchant);
  const isOwner = String(merchant?.role ?? '').toLowerCase() === 'owner';

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamRole>('DEVELOPER');
  const [inviting, setInviting] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);
  const [removing, setRemoving] = useState(false);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/merchants/team', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load team members');
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.members)
          ? data.members
          : [];
      setMembers(list.map((m: Record<string, unknown>) => normalizeMember(m)));
    } catch (err) {
      toast.error(getErrorMessage(err) ?? 'Failed to load team members');
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inviteEmail.trim()) {
      toast.error('Email is required');
      return;
    }
    setInviting(true);
    try {
      const res = await fetch('/merchants/team/invitations', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message ?? 'Failed to send invitation');
      }
      toast.success(`Invitation sent to ${inviteEmail.trim()}`);
      setInviteEmail('');
      setInviteRole('DEVELOPER');
      await loadMembers();
    } catch (err) {
      toast.error(getErrorMessage(err) ?? 'Failed to send invitation');
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async () => {
    if (!memberToRemove) return;
    setRemoving(true);
    try {
      const res = await fetch(`/merchants/team/members/${memberToRemove.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message ?? 'Failed to remove member');
      }
      toast.success(`${memberToRemove.email} removed from team`);
      setMembers((prev) => prev.filter((m) => m.id !== memberToRemove.id));
      setMemberToRemove(null);
    } catch (err) {
      toast.error(getErrorMessage(err) ?? 'Failed to remove member');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
        Team
      </h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Manage team members and invite new people to this merchant account.
      </p>

      <section className="mt-8" aria-labelledby="team-members-heading">
        <h2
          id="team-members-heading"
          className="text-lg font-medium text-gray-900 dark:text-gray-100"
        >
          Team members
        </h2>

        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading team members…</p>
        ) : members.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">No team members found.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Role</th>
                  <th className="py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr
                    key={member.id}
                    className="border-b last:border-0 border-gray-200 dark:border-gray-700"
                  >
                    <td className="py-3 pr-4 text-gray-900 dark:text-gray-100">
                      {member.name || '—'}
                    </td>
                    <td className="py-3 pr-4 text-gray-700 dark:text-gray-300">
                      {member.email}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                        {member.role}
                      </span>
                    </td>
                    <td className="py-3">
                      {isOwner ? (
                        <button
                          type="button"
                          onClick={() => setMemberToRemove(member)}
                          className="rounded border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10" aria-labelledby="invite-member-heading">
        <h2
          id="invite-member-heading"
          className="text-lg font-medium text-gray-900 dark:text-gray-100"
        >
          Invite team member
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Send an invitation by email and choose the role for the new member.
        </p>

        <form className="mt-4 space-y-4 max-w-md" onSubmit={handleInvite}>
          <div>
            <label
              htmlFor="invite-email"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Email address
            </label>
            <input
              id="invite-email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
              placeholder="teammate@example.com"
              required
            />
          </div>

          <div>
            <label
              htmlFor="invite-role"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Role
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as TeamRole)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={inviting}
            className="btn-primary disabled:opacity-50"
          >
            {inviting ? 'Sending invite…' : 'Send invite'}
          </button>
        </form>
      </section>

      <ConfirmDialog
        open={memberToRemove !== null}
        title="Remove team member?"
        message={
          memberToRemove
            ? `Remove ${memberToRemove.email} from this team? They will lose access.`
            : ''
        }
        confirmLabel="Remove member"
        cancelLabel="Cancel"
        loading={removing}
        onConfirm={handleRemove}
        onCancel={() => setMemberToRemove(null)}
      />
    </div>
  );
}
