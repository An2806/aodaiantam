'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { createClient as createImplicitClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

interface AdminLoginClientProps {
  brandName?: string;
  embedded?: boolean;
}

export function AdminLoginClient({
  brandName = 'Áo Dài An Tâm',
  embedded = false,
}: AdminLoginClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [mode, setMode] = useState<'auth' | 'forgot'>('auth');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  useEffect(() => {
    async function check() {
      try {
        const { data: claimsData } = await supabase.auth.getClaims();
        const claims = claimsData?.claims as
          | { sub?: string; app_metadata?: { role?: string } }
          | undefined;
        if (claims?.sub && claims?.app_metadata?.role === 'admin') {
          router.replace('/admin');
          return;
        }

        const { data: statusRow, error: statusError } = await supabase
          .from('admin_setup_status')
          .select('has_admin')
          .eq('id', 'singleton')
          .maybeSingle();

        if (!statusError && statusRow) {
          setHasAdmin(Boolean(statusRow.has_admin));
        }
      } finally {
        setCheckingSetup(false);
      }
    }
    check();
  }, [router, supabase]);

  async function handleSetupAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setNeedsConfirmation(false);

    if (fullName.trim().length < 2) {
      setErrorMsg('Vui lòng nhập tên hiển thị của quản trị viên.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận chưa khớp.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        router.replace('/admin');
        router.refresh();
        return;
      }

      setHasAdmin(true);
      setNeedsConfirmation(true);
      setInfoMsg(
        'Đã tạo tài khoản Admin! Vui lòng mở hộp thư email để bấm link xác nhận rồi quay lại đăng nhập.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setNeedsConfirmation(false);
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('confirm') || msg.includes('not confirmed')) {
          setNeedsConfirmation(true);
          setErrorMsg(
            'Email Admin này chưa được xác nhận. Hãy mở hộp thư để bấm link xác nhận hoặc bấm "Gửi lại email xác nhận" bên dưới.'
          );
        } else {
          setErrorMsg('Email hoặc mật khẩu quản trị chưa chính xác.');
        }
        return;
      }

      const role = data.user?.app_metadata?.role;
      if (role !== 'admin') {
        await supabase.auth.signOut();
        setErrorMsg('Tài khoản này không có quyền Quản trị viên (Admin).');
        return;
      }

      router.replace('/admin');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập email trước khi gửi lại xác nhận.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      });
      if (error) {
        setErrorMsg(`Không thể gửi lại email: ${error.message}`);
        return;
      }
      setInfoMsg(`Đã gửi lại email xác nhận tới ${email.trim()}. Bạn nhớ kiểm tra cả mục Spam nhé!`);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập email Admin của bạn.');
      return;
    }
    setLoading(true);
    try {
      const implicitSupabase = createImplicitClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { auth: { flowType: 'implicit', persistSession: false } }
      );
      const redirectUrl = `${window.location.origin}/admin/reset-password`;

      const { error } = await implicitSupabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUrl,
      });
      if (error) {
        setErrorMsg(`Không thể gửi email đặt lại mật khẩu: ${error.message}`);
        return;
      }
      setInfoMsg(
        `Đã gửi link đặt lại mật khẩu tới ${email.trim()}. Vui lòng kiểm tra hộp thư (kể cả mục Spam) và bấm vào link để tạo mật khẩu mới.`
      );
    } finally {
      setLoading(false);
    }
  }

  const card = (
    <div className="w-full max-w-4xl mx-auto overflow-hidden rounded-3xl border border-[#eee49b] bg-white shadow-xl grid md:grid-cols-12">
      {/* Left Brand Column */}
      <div className="md:col-span-5 bg-[#fffbe0] p-7 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#eee49b]">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4d618] font-bold text-[#1f2414]">
              ✿
            </span>
            <div>
              <strong className="block font-serif-display text-lg text-[#1f2414]">
                {brandName}
              </strong>
              <span className="text-[11px] text-[#7f856f]">
                Cổng Quản Trị Website (CMS)
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#eee49b] px-3 py-1 text-[11px] font-bold text-[#8c6d00]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Đăng nhập quản trị web
          </span>

          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1f2414]">
            {mode === 'forgot'
              ? 'Khôi Phục Mật Khẩu'
              : hasAdmin
                ? 'Đăng Nhập Quản Trị'
                : 'Thiết Lập Admin Đầu Tiên'}
          </h2>
          <p className="text-xs sm:text-sm text-[#535844] leading-relaxed">
            {mode === 'forgot'
              ? 'Nhập email quản trị của bạn để nhận liên kết đặt lại mật khẩu mới qua email.'
              : hasAdmin
                ? 'Đăng nhập tài khoản quản trị để cập nhật sản phẩm, xử lý đơn hàng, quản lý bài viết, mã giảm giá và nội dung website.'
                : 'Hệ thống chưa có tài khoản Admin. Tạo tài khoản Admin đầu tiên để mở khóa toàn bộ bảng điều khiển CMS.'}
          </p>

          <ul className="space-y-1.5 pt-1 text-xs text-[#535844]">
            <li>• Quản lý danh mục &amp; sản phẩm áo dài</li>
            <li>• Theo dõi &amp; cập nhật trạng thái đơn hàng</li>
            <li>• Đăng bài viết, mã khuyến mãi &amp; nội dung trang chủ</li>
          </ul>
        </div>

        <div className="pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8c6d00] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại trang bán hàng
          </Link>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="md:col-span-7 p-7 sm:p-8 flex flex-col justify-center">
        {checkingSetup ? (
          <div className="py-12 text-center text-sm text-[#7f856f]">
            Đang kiểm tra trạng thái quản trị...
          </div>
        ) : (
          <div className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 space-y-2">
                <p>{errorMsg}</p>
                {needsConfirmation && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendConfirmation}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-rose-300 px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <Mail className="h-3 w-3" />
                    Gửi lại email xác nhận
                  </button>
                )}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                {infoMsg}
              </div>
            )}

            {mode === 'forgot' ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Email Admin đã đăng ký *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="VD: admin@aodaiantam.vn"
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#f4d618] py-3 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                  {loading ? 'Đang gửi email...' : 'Gửi Link Đặt Lại Mật Khẩu'}
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('auth');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-xs font-bold text-[#8c6d00] hover:underline"
                  >
                    ← Quay lại đăng nhập
                  </button>
                </div>
              </form>
            ) : !hasAdmin ? (
              <form onSubmit={handleSetupAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Tên hiển thị / Chủ shop *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ví dụ: An Tâm Admin"
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Email đăng nhập Admin *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@aodaiantam.vn"
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Mật khẩu (tối thiểu 6 ký tự) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu Admin"
                      className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 pr-10 text-sm focus:border-[#8c6d00] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-2.5 text-[#7f856f]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Nhập lại mật khẩu *
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Xác nhận mật khẩu"
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#f4d618] py-3 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
                >
                  {loading ? 'Đang khởi tạo...' : 'Tạo Tài Khoản Admin & Vào CMS'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1f2414] mb-1">
                    Email đăng nhập quản trị *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Nhập email quản trị viên"
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-[#1f2414]">
                      Mật khẩu *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className="text-xs font-bold text-[#8c6d00] hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 pr-10 text-sm focus:border-[#8c6d00] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-2.5 text-[#7f856f]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#f4d618] py-3 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" />
                  {loading ? 'Đang đăng nhập...' : 'Đăng Nhập Quản Trị Web'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return card;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fefff5] via-white to-[#fffbe0] flex items-center justify-center p-5">
      {card}
    </div>
  );
}
