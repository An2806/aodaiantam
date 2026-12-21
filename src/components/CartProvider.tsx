'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Coupon, Product } from '@/types/database';
import { COLOR_META } from '@/types/database';
import { trackAddToCart } from '@/lib/analytics';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  isCartOpen: boolean;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  setCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    size: string,
    colorKey: string,
    qty?: number,
    colorLabelOverride?: string
  ) => void;
  updateQty: (index: number, delta: number) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
  syncCartWithLiveProducts: (liveProducts: Product[]) => {
    removedCount: number;
    updatedPriceCount: number;
  };
  applyCouponObject: (coupon: Coupon | null, discountAmount?: number) => void;
  pendingCouponCode: string;
  setPendingCouponCode: (code: string) => void;
  showToast: (message: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_STORAGE_KEY = 'antam_cart_v3';
const COUPON_STORAGE_KEY = 'antam_pending_coupon_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [pendingCouponCode, setPendingCouponCode] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const savedCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
      if (savedCoupon) {
        setPendingCouponCode(savedCoupon);
      }
    } catch {
      // ignore invalid storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (pendingCouponCode) {
      localStorage.setItem(COUPON_STORAGE_KEY, pendingCouponCode);
    } else {
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  }, [pendingCouponCode, hydrated]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items]
  );

  // Re-compute coupon discount whenever subtotal changes
  useEffect(() => {
    if (!appliedCoupon) {
      setCouponDiscount(0);
      return;
    }
    if (subtotal < appliedCoupon.min_order_amount || subtotal <= 0) {
      setCouponDiscount(0);
      return;
    }
    if (appliedCoupon.discount_type === 'fixed') {
      setCouponDiscount(Math.min(subtotal, appliedCoupon.discount_value));
    } else {
      const raw = Math.round((subtotal * appliedCoupon.discount_value) / 100);
      setCouponDiscount(
        appliedCoupon.max_discount_amount
          ? Math.min(subtotal, raw, appliedCoupon.max_discount_amount)
          : Math.min(subtotal, raw)
      );
    }
  }, [subtotal, appliedCoupon]);

  const showToast = (message: string) => {
    setToastMsg(message);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === message ? null : prev));
    }, 3400);
  };

  const addToCart = (
    product: Product,
    size: string,
    colorKey: string,
    qty = 1,
    colorLabelOverride?: string
  ) => {
    const chosenColor = colorKey || product.colors[0] || 'trang';
    const colorLabel = colorLabelOverride || COLOR_META[chosenColor]?.label || chosenColor;
    const chosenSize = size || product.sizes[0] || 'M';
    const image = product.images[0] || '/images/hero-banner.jpg';

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id &&
          i.size === chosenSize &&
          i.colorKey === chosenColor
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          image,
          size: chosenSize,
          colorKey: chosenColor,
          colorLabel,
          qty,
        },
      ];
    });
    trackAddToCart(product, chosenSize, colorLabel, qty);
    showToast(`Đã thêm "${product.name}" (${colorLabel} • ${chosenSize}) vào giỏ hàng!`);
  };

  const updateQty = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.qty + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...target, qty: newQty };
      }
      return next;
    });
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setPendingCouponCode('');
  };

  const syncCartWithLiveProducts = (liveProducts: Product[]) => {
    const liveMap = new Map(liveProducts.map((p) => [p.id, p]));
    let removedCount = 0;
    let updatedPriceCount = 0;

    setItems((prev) => {
      const next: CartItem[] = [];
      for (const item of prev) {
        const live = liveMap.get(item.productId);
        if (!live) {
          removedCount += 1;
          continue;
        }
        const liveImage =
          Array.isArray(live.images) && live.images[0] ? live.images[0] : item.image;
        if (live.price !== item.price || live.name !== item.name || liveImage !== item.image) {
          if (live.price !== item.price) updatedPriceCount += 1;
          next.push({
            ...item,
            name: live.name,
            slug: live.slug,
            price: live.price,
            image: liveImage,
          });
        } else {
          next.push(item);
        }
      }
      return next;
    });

    return { removedCount, updatedPriceCount };
  };

  const applyCouponObject = (coupon: Coupon | null, discountAmount = 0) => {
    setAppliedCoupon(coupon);
    setCouponDiscount(discountAmount);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        isCartOpen,
        appliedCoupon,
        couponDiscount,
        setCartOpen,
        addToCart,
        updateQty,
        removeItem,
        clearCart,
        syncCartWithLiveProducts,
        applyCouponObject,
        pendingCouponCode,
        setPendingCouponCode,
        showToast,
      }}
    >
      {children}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#eee49b] bg-[#1f2414] px-5 py-3.5 text-center text-sm font-medium text-[#fffbe0] shadow-xl"
        >
          {toastMsg}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
