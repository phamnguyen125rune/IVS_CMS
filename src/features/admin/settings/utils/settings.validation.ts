import type { GeneralInfo } from '@/types/setting.type';

const isValidEmail = (value: string): boolean => {
  if (!value.trim()) {
    return true;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

const isValidUrl = (value: string): boolean => {
  if (!value.trim()) {
    return true;
  }

  try {
    const url = new URL(value.trim());

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const isValidPhone = (value: string): boolean => {
  if (!value.trim()) {
    return true;
  }

  return /^\+?[0-9\s().-]{8,20}$/.test(value.trim());
};

export const validateGeneralInfo = (data: GeneralInfo): string | null => {
  if (!data.logo?.trim()) {
    return 'Logo không được để trống.';
  }

  if (!data.companyName?.trim()) {
    return 'Tên công ty không được để trống.';
  }

  if (data.websiteName && data.websiteName.length > 60) {
    return 'Tên website không được vượt quá 60 ký tự.';
  }

  if (data.email && !isValidEmail(data.email)) {
    return 'Email không đúng định dạng.';
  }

  if (data.companyPhoneNumber && !isValidPhone(data.companyPhoneNumber)) {
    return 'Số điện thoại không đúng định dạng.';
  }

  const socialLinks = [
    ['Facebook', data.facebookLink],
    ['Twitter', data.twitterLink],
    ['Instagram', data.instagramLink],
    ['LinkedIn', data.linkedinLink],
    ['YouTube', data.youtubeLink],
    ['Zalo', data.zaloLink],
  ] as const;

  for (const [name, value] of socialLinks) {
    if (value && !isValidUrl(value)) {
      return `${name} link không đúng định dạng URL.`;
    }
  }

  if (data.mapEmbedUrl && !isValidUrl(data.mapEmbedUrl)) {
    return 'Google Maps Embed URL không đúng định dạng.';
  }

  return null;
};
