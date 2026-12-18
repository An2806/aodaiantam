import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';

const MEDIA_FOLDERS = ['products', 'articles', 'hero', 'uploads'] as const;

export async function GET() {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const results = await Promise.all(
    MEDIA_FOLDERS.map(async (folder) => {
      const { data } = await supabase.storage.from('media').list(folder, {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      });
      return (data ?? [])
        .filter((item) => item.name && !item.name.startsWith('.'))
        .map((item) => {
          const path = `${folder}/${item.name}`;
          const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);
          return {
            name: item.name,
            path,
            folder,
            url: urlData.publicUrl,
            created_at: item.created_at ?? null,
          };
        });
    })
  );

  return NextResponse.json({ files: results.flat() });
}

export async function DELETE(request: NextRequest) {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as { path?: string };
    const path = String(body.path || '').trim();
    if (!path || path.includes('..')) {
      return NextResponse.json({ error: 'Đường dẫn ảnh không hợp lệ.' }, { status: 400 });
    }

    const { error } = await supabase.storage.from('media').remove([path]);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Yêu cầu xóa ảnh không hợp lệ.' }, { status: 400 });
  }
}
