export interface MapLocationDetails {
  placeName: string | null;
  lat: string | null;
  lng: string | null;
}

export function extractMapUrl(input: string): string {
  const iframeSource = input.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/i)?.[1];
  const value = (iframeSource ?? input).trim().replace(/&amp;/g, '&');
  return /^(?:maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(value) ? `https://${value}` : value;
}

export function getMapLocationDetails(input: string): MapLocationDetails {
  const value = extractMapUrl(input);
  if (!/^https?:\/\//i.test(value)) {
    return { placeName: null, lat: null, lng: null };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { placeName: null, lat: null, lng: null };
  }

  let decodedUrl = value;
  try {
    decodedUrl = decodeURIComponent(value);
  } catch {
    // Keep the original URL when it contains malformed percent-encoding.
  }

  const dataCoordinates = decodedUrl.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const atCoordinates = decodedUrl.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  const query = url.searchParams.get('q') || url.searchParams.get('query');
  const queryCoordinates = query?.match(/^\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\s*$/);
  const coordinates = dataCoordinates ?? atCoordinates ?? queryCoordinates;

  const placeMatch = url.pathname.match(/\/maps\/place\/([^/]+)/i);
  let placeName: string | null = placeMatch?.[1] ?? query ?? null;
  if (placeName) {
    try {
      placeName = decodeURIComponent(placeName.replace(/\+/g, ' '));
    } catch {
      placeName = placeName.replace(/\+/g, ' ');
    }
  }

  if (queryCoordinates && placeName === query) {
    placeName = null;
  }

  return {
    placeName,
    lat: coordinates?.[1] ?? null,
    lng: coordinates?.[2] ?? null,
  };
}

export function isGoogleMapsUrl(input: string): boolean {
  const value = extractMapUrl(input);
  if (!/^https?:\/\//i.test(value)) {
    return false;
  }

  try {
    const url = new URL(value);
    const isGoogleDomain = /(?:^|\.)google\.[a-z.]+$/i.test(url.hostname);
    return (
      url.protocol === 'https:' &&
      isGoogleDomain &&
      (url.hostname.startsWith('maps.google.') || url.pathname.includes('/maps'))
    );
  } catch {
    return false;
  }
}

export function isShortGoogleMapsUrl(input: string): boolean {
  const value = extractMapUrl(input);
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'maps.app.goo.gl' ||
        (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps')))
    );
  } catch {
    return false;
  }
}

export function resolveMapEmbedUrl(input: string): string {
  const value = extractMapUrl(input);

  if (!value) {
    throw new Error('Vui lòng nhập địa chỉ hoặc URL Google Maps.');
  }

  if (isShortGoogleMapsUrl(value)) {
    throw new Error('Hãy dùng nút Tìm bằng URL để giải mã link Google Maps rút gọn.');
  }

  if (/^https?:\/\//i.test(value)) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error('URL Google Maps không hợp lệ.');
    }

    if (isGoogleMapsUrl(value) && url.pathname.includes('/maps/embed')) {
      if (value.length > 45 && !/[?&]pb=$/.test(value)) {
        return value;
      }

      throw new Error('URL Google Maps Embed đang bị cắt cụt. Hãy nhập lại URL đầy đủ.');
    }

    if (isGoogleMapsUrl(value)) {
      const { lat, lng, placeName } = getMapLocationDetails(value);
      if (lat && lng) {
        return `https://maps.google.com/maps?q=${lat},${lng}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
      }

      const query = url.searchParams.get('q') || url.searchParams.get('query');
      const location = placeName || query;
      if (location) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(location)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
      }

      throw new Error('URL Google Maps không chứa tên địa chỉ hoặc tọa độ.');
    }
  }

  return `https://maps.google.com/maps?q=${encodeURIComponent(value)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

export function createAddressMapEmbedUrl(address: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address.trim())}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}
