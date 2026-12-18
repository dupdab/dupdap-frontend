import { apiClient } from './client';

export interface TeamInvitation {
  id: string;
  email: string;
  role: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  createdAt: string;
  expiresAt?: string;
}

export interface ResendInvitationResponse {
  success: boolean;
  message?: string;
}

export async function resendTeamInvitation(
  invitationId: string
): Promise<ResendInvitationResponse> {
  return apiClient.post<ResendInvitationResponse>(
    `/merchants/team/invitations/${encodeURIComponent(invitationId)}/resend`
  );
}
