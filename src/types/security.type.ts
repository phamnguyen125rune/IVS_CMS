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

export type CaptchaLoginMode = 'OFF' | 'AFTER_FAILS' | 'ALWAYS';

export interface CaptchaSecuritySettings {
  enabled: boolean;
  siteKey: string;
  loginMode: CaptchaLoginMode;
  loginFailThreshold: number;
  forgotPassword: boolean;
  contactForm: boolean;
}

export interface SecurityEnvStatus {
  jwtSecretConfigured: boolean;
  refreshCookieSecure: boolean;
  openApiEnabled: boolean;
  mailConfigured: boolean;
  googleOAuthConfigured: boolean;
  cloudinaryConfigured: boolean;
  turnstileSecretConfigured: boolean;
}

export interface SecuritySettings {
  password: PasswordSecuritySettings;
  lockout: LockoutSecuritySettings;
  session: SessionSecuritySettings;
  oauth: OAuthSecuritySettings;
  otp: OtpSecuritySettings;
  captcha: CaptchaSecuritySettings;
  availableOAuthRoles: string[];
  envStatus: SecurityEnvStatus;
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
