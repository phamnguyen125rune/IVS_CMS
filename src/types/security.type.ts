export interface PasswordSecuritySettings {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireDigit: boolean;
  minDigits: number;
  requireSpecialChar: boolean;
}

export interface LockoutSecuritySettings {
  enabled: boolean;
  maxAttempts: number;
  durationsMinutes: number[];
}

export interface SessionSecuritySettings {
  accessTokenMinutes: number;
  refreshTokenDays: number;
}

export interface OAuthSecuritySettings {
  googleEnabled: boolean;
  autoProvisionUser: boolean;
  defaultRoleName: string;
  allowedDomains: string[];
}

export interface OtpSecuritySettings {
  validityMinutes: number;
  resendDelaySeconds: number;
  maxAttempts: number;
  resetTokenValidityMinutes: number;
}

export interface SecurityEnvStatus {
  dbStorageReady: boolean;
  jwtSecretConfigured: boolean;
  refreshCookieSecure: boolean;
  openApiEnabled: boolean;
  mailConfigured: boolean;
  googleOAuthConfigured: boolean;
  cloudinaryConfigured: boolean;
}

export interface SecuritySettings {
  storageMode: 'database' | 'config_fallback';
  password: PasswordSecuritySettings;
  lockout: LockoutSecuritySettings;
  session: SessionSecuritySettings;
  oauth: OAuthSecuritySettings;
  otp: OtpSecuritySettings;
  availableOAuthRoles: string[];
  envStatus: SecurityEnvStatus;
}

export interface PublicSecurityPolicy {
  googleOAuthEnabled: boolean;
  passwordPolicy: PasswordSecuritySettings;
}
