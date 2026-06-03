import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { userRepository } from '@/repositories/userRepository';
import { z } from 'zod';

const updateRoleSchema = z.object({
  role: z.enum(['ADMIN', 'USER']),
});

// PUT /api/users/[id]/role (Admin Only)
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = updateRoleSchema.parse(body);

    // Prevent admin from removing their own admin role
    if (id === session.user.id && validatedData.role !== 'ADMIN') {
      return NextResponse.json({ error: 'You cannot revoke your own ADMIN role.' }, { status: 400 });
    }

    const updatedUser = await userRepository.updateRole(id, validatedData.role);
    const { password, ...safeUser } = updatedUser;
    return NextResponse.json(safeUser);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || 'Failed to update user role' }, { status: 400 });
  }
}
