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
  multiDeviceEnabled: boolean;
  refreshRotationEnabled: boolean;
  reuseDetectionEnabled: boolean;
  refreshGraceSeconds: number;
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

export type CaptchaLoginMode = 'OFF' | 'AFTER_FAILS' | 'ALWAYS';

export interface CaptchaSecuritySettings {
  enabled: boolean;
  siteKey: string;
  loginMode: CaptchaLoginMode;
  loginFailThreshold: number;
  forgotPassword: boolean;
  contactForm: boolean;
}

export type MfaMode = 'OFF' | 'OPTIONAL' | 'REQUIRED';

export interface MfaSecuritySettings {
  enabled: boolean;
  gracePeriodDays: number;
  recoveryCodesEnabled: boolean;
  maxChallengeAttempts: number;
}

export interface RoleSecurityPolicy {
  roleId: number;
  roleName: string;
  isSystem: boolean;
  isProtected: boolean;
  mfaMode: MfaMode;
  maxSessions: number;
  totalUsers: number;
  mfaEnabledUsers: number;
  updatedAt?: string | null;
}

export interface SecurityEnvStatus {
  jwtSecretConfigured: boolean;
  refreshCookieSecure: boolean;
  openApiEnabled: boolean;
  mailConfigured: boolean;
  googleOAuthConfigured: boolean;
  cloudinaryConfigured: boolean;
  turnstileSecretConfigured: boolean;
  totpEncryptionKeyConfigured: boolean;
}

export interface SecuritySettings {
  password: PasswordSecuritySettings;
  lockout: LockoutSecuritySettings;
  session: SessionSecuritySettings;
  oauth: OAuthSecuritySettings;
  otp: OtpSecuritySettings;
  captcha: CaptchaSecuritySettings;
  mfa: MfaSecuritySettings;
  availableOAuthRoles: string[];
  envStatus: SecurityEnvStatus;
}

export interface MfaStatus {
  globalEnabled: boolean;
  totpKeyConfigured: boolean;
  enabled: boolean;
  roleMfaMode: MfaMode;
  recoveryCodesEnabled: boolean;
  remainingRecoveryCodes: number;
  verifiedAt?: string | null;
  graceDeadline?: string | null;
}

export interface MfaSetupResponse {
  secret: string;
  otpauthUri: string;
  issuer: string;
}

export interface MfaRecoveryCodesResponse {
  recoveryCodes: string[];
}

export interface ActiveSession {
  sessionId: number;
  deviceId: string | null;
  deviceName: string;
  ipAddress: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  expiredAt: string | null;
  current: boolean;
}

export interface PublicSecurityPolicy {
  googleOAuthEnabled: boolean;
  passwordPolicy: PasswordSecuritySettings;
  captchaEnabled: boolean;
  captchaSiteKey: string;
  captchaLoginMode: CaptchaLoginMode;
  captchaLoginFailThreshold: number;
  captchaForgotPassword: boolean;
  captchaContactForm: boolean;
}
