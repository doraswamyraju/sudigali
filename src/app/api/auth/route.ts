import { NextRequest, NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import {
  createOrUpdateUser,
  getUserByEmail,
  getUserById,
  sanitizeUser,
  updateUserPhone,
  upsertGoogleUser,
} from '@/lib/sudigaliService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const googleClientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '';

    if (id) {
      const user = getUserById(id);
      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
      return NextResponse.json({
        user: sanitizeUser(user),
        googleClientId,
      });
    }

    return NextResponse.json({ googleClientId });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Auth check failed' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'login') {
      const { email, password } = body;
      if (!email || !password) {
        return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
      }
      const user = getUserByEmail(email);
      if (!user || user.password !== password) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }
      if (!user.isActive) {
        return NextResponse.json({ error: 'Account deactivated' }, { status: 403 });
      }
      const safe = sanitizeUser(user);
      return NextResponse.json({
        success: true,
        user: safe,
        requiresPhone: !safe.phone?.trim(),
      });
    }

    if (action === 'signup') {
      const { name, email, phone, password } = body;
      if (!name || !email || !phone || !password) {
        return NextResponse.json(
          { error: 'Name, email, phone number, and password are required' },
          { status: 400 }
        );
      }
      if (getUserByEmail(email)) {
        return NextResponse.json(
          { error: 'Email already registered. Please sign in.' },
          { status: 400 }
        );
      }
      const user = createOrUpdateUser({
        name,
        email,
        phone,
        password,
        role: 'customer',
      });
      return NextResponse.json({ success: true, user, requiresPhone: false }, { status: 201 });
    }

    if (action === 'google') {
      const { credential } = body;
      if (!credential) {
        return NextResponse.json({ error: 'Google ID token missing' }, { status: 400 });
      }

      const clientId =
        process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

      let payload: { email?: string; name?: string; picture?: string } | undefined;

      if (clientId) {
        const client = new OAuth2Client(clientId);
        const ticket = await client.verifyIdToken({
          idToken: credential,
          audience: clientId,
        });
        payload = ticket.getPayload();
      } else {
        const verifyRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
        );
        if (verifyRes.ok) {
          payload = await verifyRes.json();
        }
      }

      if (!payload?.email) {
        return NextResponse.json(
          { error: 'Unable to verify Google account.' },
          { status: 401 }
        );
      }

      const user = upsertGoogleUser({
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        picture: payload.picture,
      });

      return NextResponse.json({
        success: true,
        user,
        requiresPhone: !user.phone?.trim(),
      });
    }

    if (action === 'complete_phone') {
      const { userId, phone } = body;
      const digits = String(phone || '').replace(/\D/g, '');
      if (!userId || digits.length < 10) {
        return NextResponse.json(
          { error: 'Please enter a valid 10+ digit phone number.' },
          { status: 400 }
        );
      }
      const user = updateUserPhone(userId, String(phone).trim());
      return NextResponse.json({ success: true, user, requiresPhone: false });
    }

    return NextResponse.json({ error: 'Unknown auth action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Authentication failed' },
      { status: 500 }
    );
  }
}
