import { NextResponse } from 'next/server';
import { getAdminDashboardData, requireAdmin } from '@/lib/admin-api';

export async function GET() {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const data = await getAdminDashboardData(supabase);
  return NextResponse.json(data);
}
