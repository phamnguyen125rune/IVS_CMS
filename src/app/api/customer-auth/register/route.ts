import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

interface CustomerPayload {
  credential?: string;
}

interface GoogleTokenInfo {
  aud?: string;
  email?: string;
  email_verified?: string | boolean;
  exp?: string;
  iss?: string;
  name?: string;
  picture?: string;
}

const VALID_GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as CustomerPayload;
    const credential = typeof payload.credential === 'string' ? payload.credential.trim() : '';
    if (!credential) {
      return NextResponse.json(
        { message: 'Khách hàng chỉ được đăng nhập bằng Google' },
        { status: 400 }
      );
    }

    const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!expectedClientId) {
      return NextResponse.json(
        { message: 'Chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID trên máy chủ' },
        { status: 500 }
      );
    }

    const googleProfile = await verifyGoogleIdToken(credential, expectedClientId);
    if (!googleProfile) {
      return NextResponse.json(
        { message: 'Token Google không hợp lệ hoặc đã hết hạn' },
        { status: 401 }
      );
    }

    const customer = {
      fullname: (googleProfile.name || '').trim(),
      email: (googleProfile.email || '').trim().toLowerCase(),
      avatarUrl: googleProfile.picture || '',
      provider: 'google',
      registeredAt: new Date().toISOString(),
    };

    if (!customer.fullname || !customer.email) {
      return NextResponse.json(
        { message: 'Google không trả về đủ tên và email khách hàng' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(
      'customer_profile',
      Buffer.from(JSON.stringify(customer)).toString('base64url'),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    return NextResponse.json({ customer });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Không đăng ký được khách hàng';
    return NextResponse.json({ message }, { status: 500 });
  }
}

async function verifyGoogleIdToken(
  idToken: string,
  expectedAudience: string
): Promise<GoogleTokenInfo | null> {
  try {
    const verifyUrl = new URL('https://oauth2.googleapis.com/tokeninfo');
    verifyUrl.searchParams.set('id_token', idToken);

    const response = await fetch(verifyUrl.toString(), {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return null;
    }

    const tokenInfo = (await response.json()) as GoogleTokenInfo;
    const isEmailVerified =
      tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';
    const expiresAtSec = Number(tokenInfo.exp);
    const nowSec = Math.floor(Date.now() / 1000);

    if (
      tokenInfo.aud !== expectedAudience ||
      !tokenInfo.iss ||
      !VALID_GOOGLE_ISSUERS.has(tokenInfo.iss) ||
      !isEmailVerified ||
      !Number.isFinite(expiresAtSec) ||
      expiresAtSec <= nowSec
    ) {
      return null;
    }

    return tokenInfo;
  } catch {
    return null;
  }
}
