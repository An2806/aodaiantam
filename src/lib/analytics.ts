import type { CartItem, Product } from '@/types/database';

function sendGtagEvent(eventName: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return;
  }
  window.gtag('event', eventName, params);
}

function toGaProductItem(product: Product, qty = 1, variant?: string) {
  return {
    item_id: product.slug || product.id,
    item_name: product.name,
    item_category: product.category?.name || 'Áo dài',
    item_variant: variant,
    price: product.price,
    quantity: qty,
  };
}

function toGaCartItem(item: CartItem) {
  return {
    item_id: item.slug || item.productId,
    item_name: item.name,
    item_variant: `${item.colorLabel} - ${item.size}`,
    price: item.price,
    quantity: item.qty,
  };
}

export function trackViewItem(product: Product) {
  sendGtagEvent('view_item', {
    currency: 'VND',
    value: product.price,
    items: [toGaProductItem(product, 1)],
  });
}

export function trackAddToCart(
  product: Product,
  size: string,
  colorLabel: string,
  qty: number
) {
  sendGtagEvent('add_to_cart', {
    currency: 'VND',
    value: product.price * qty,
    items: [toGaProductItem(product, qty, `${colorLabel} - ${size}`)],
  });
}

export function trackBeginCheckout(
  items: CartItem[],
  subtotal: number,
  couponCode?: string
) {
  sendGtagEvent('begin_checkout', {
    currency: 'VND',
    value: subtotal,
    ...(couponCode ? { coupon: couponCode } : {}),
    items: items.map(toGaCartItem),
  });
}

export function trackPurchase(
  orderCode: string,
  items: CartItem[],
  totalAmount: number,
  shippingFee: number,
  couponCode?: string
) {
  sendGtagEvent('purchase', {
    transaction_id: orderCode,
    currency: 'VND',
    value: totalAmount,
    shipping: shippingFee,
    ...(couponCode ? { coupon: couponCode } : {}),
    items: items.map(toGaCartItem),
  });
}

export function trackContactClick(
  channel: 'phone' | 'zalo',
  source: string,
  itemName?: string
) {
  sendGtagEvent('contact_click', {
    method: channel,
    source,
    ...(itemName ? { item_name: itemName } : {}),
  });
}
