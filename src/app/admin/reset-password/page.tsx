'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    async function init() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      } else if (window.location.hash.includes('access_token=')) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const access_token = hashParams.get('access_token');
        const refresh_token = hashParams.get('refresh_token');
        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token });
        }
      }
      setReady(true);
    }
    init();
  }, [supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 6) {
      setErrorMsg('Mật khẩu mới cần tối thiểu 6 ký tự.');
      return;
    }
    if (password !== confirm) {
      setErrorMsg('Mật khẩu nhập lại chưa khớp.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(
          `Không thể đặt lại mật khẩu (${error.message}). Link có thể đã hết hạn, vui lòng yêu cầu link mới.`
        );
        return;
      }
      setDone(true);
      window.setTimeout(() => {
        router.replace('/admin');
      }, 1500);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fefff5] via-white to-[#fffbe0] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl border border-[#eee49b] bg-white p-7 sm:p-8 shadow-xl space-y-5">
        <div className="text-center space-y-2">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f4d618] text-[#1f2414]">
            <KeyRound className="h-5 w-5" />
          </span>
          <h1 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Đặt Mật Khẩu Admin Mới
          </h1>
          <p className="text-xs text-[#535844]">
            Nhập mật khẩu mới cho tài khoản quản trị Áo Dài An Tâm
          </p>
        </div>

        {done ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm font-bold text-emerald-800">
              Đã đổi mật khẩu thành công! Đang chuyển vào trang Quản trị...
            </p>
          </div>
        ) : !ready ? (
          <div className="py-8 text-center text-sm text-[#7f856f]">
            Đang xác thực liên kết...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#1f2414] mb-1">
                Mật khẩu mới (tối thiểu 6 ký tự) *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 pr-10 text-sm focus:border-[#8c6d00] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-[#7f856f]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1f2414] mb-1">
                Nhập lại mật khẩu mới *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#f4d618] py-3 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
            >
              {loading ? 'Đang cập nhật...' : 'Lưu Mật Khẩu Mới'}
            </button>

            <div className="text-center">
              <Link href="/admin/login" className="text-xs font-bold text-[#8c6d00] hover:underline">
                ← Quay lại đăng nhập
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
