import { NextRequest, NextResponse } from 'next/server';
import {
  createOrUpdateUser,
  deleteUserById,
  getAllUsers,
  getUserById,
} from '@/lib/sudigaliService';
import { UserRole } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requesterId = searchParams.get('requesterId') || '';
    const requester = getUserById(requesterId);

    if (!requester || (requester.role !== 'superadmin' && requester.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    let users = getAllUsers();

    // Admin MUST only see users OTHER than admin and superadmin
    if (requester.role === 'admin') {
      users = users.filter((u) => u.role !== 'admin' && u.role !== 'superadmin');
    }

    return NextResponse.json({ users });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { requesterId, user } = body as {
      requesterId: string;
      user: {
        id?: string;
        email: string;
        name: string;
        phone: string;
        role: UserRole;
        password?: string;
        isActive?: boolean;
      };
    };

    const requester = getUserById(requesterId || '');
    if (!requester || (requester.role !== 'superadmin' && requester.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!user?.email || !user?.name) {
      return NextResponse.json({ error: 'Email and Name are required' }, { status: 400 });
    }

    // Admin can only manage/assign 'employee' or 'customer'
    if (requester.role === 'admin') {
      if (user.role === 'admin' || user.role === 'superadmin') {
        return NextResponse.json(
          { error: 'Only Super Admin can create or assign Admin / Super Admin roles.' },
          { status: 403 }
        );
      }
      if (user.id) {
        const target = getUserById(user.id);
        if (target && (target.role === 'admin' || target.role === 'superadmin')) {
          return NextResponse.json(
            { error: 'Admin cannot modify Admin or Super Admin accounts.' },
            { status: 403 }
          );
        }
      }
    }

    const saved = createOrUpdateUser({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone || '',
      role: user.role || 'customer',
      password: user.password,
      isActive: user.isActive,
    });

    return NextResponse.json({ success: true, user: saved }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save user' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const requesterId = searchParams.get('requesterId') || '';
    const targetId = searchParams.get('id') || '';

    const requester = getUserById(requesterId);
    const target = getUserById(targetId);

    if (!requester || (requester.role !== 'superadmin' && requester.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!target) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    if (requester.id === target.id) {
      return NextResponse.json({ error: 'Cannot delete your own logged-in account' }, { status: 400 });
    }
    if (
      requester.role === 'admin' &&
      (target.role === 'admin' || target.role === 'superadmin')
    ) {
      return NextResponse.json({ error: 'Only Super Admin can delete Admin accounts' }, { status: 403 });
    }

    deleteUserById(targetId);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete user' },
      { status: 500 }
    );
  }
}
