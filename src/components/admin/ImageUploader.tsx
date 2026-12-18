'use client';

import React, { useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface ImageUploaderProps {
  onUploaded: (url: string) => void;
  label?: string;
  folder?: string;
}

export function ImageUploader({
  onUploaded,
  label = 'Tải ảnh lên Supabase',
  folder = 'uploads',
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP...).');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn.');
      e.target.value = '';
      return;
    }

    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeName = `${folder}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('media')
        .upload(safeName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadErr) {
        setError(uploadErr.message);
        return;
      }

      const { data } = supabase.storage.from('media').getPublicUrl(safeName);
      onUploaded(data.publicUrl);
    } catch {
      setError('Không thể tải ảnh lên lúc này.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-3.5 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618] transition">
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ImagePlus className="h-3.5 w-3.5 text-[#8c6d00]" />
        )}
        <span>{uploading ? 'Đang tải...' : label}</span>
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          onChange={handleFileChange}
          className="hidden"
        />
      </label>
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </div>
  );
}
