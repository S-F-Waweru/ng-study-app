export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  emailConfirmed: boolean;
  roles: string[];
}

export interface AuthTokens {
  accessToken: string;
  expiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
  user: AuthUser;
}

/** `Setup`: invite-only, but the configured admin has no account yet. */
export type RegistrationMode = 'Open' | 'InviteOnly' | 'Setup' | 'Closed';

/** 202 answer used when the next step happens in the user's mailbox. */
export interface AuthMessage {
  message: string;
}
