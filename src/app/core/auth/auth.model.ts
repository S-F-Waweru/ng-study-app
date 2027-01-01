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

/** 202 answer used when the next step happens in the user's mailbox. */
export interface AuthMessage {
  message: string;
}
