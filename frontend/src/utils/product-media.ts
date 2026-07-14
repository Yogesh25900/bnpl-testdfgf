import type { InventoryItem } from '@/api/inventory.api';
import { resolveMediaUrl } from '@/api/client';

const PRODUCT_IMAGES: Record<string, string> = {
  Smartphone: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=900&h=900&fit=crop',
  Laptop: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900&h=900&fit=crop',
  Accessories: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=900&h=900&fit=crop',
  Tablet: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&h=900&fit=crop',
  Audio: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&h=900&fit=crop',
  Monitors: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=900&h=900&fit=crop',
  Storage: 'https://images.unsplash.com/photo-1624705002806-5d72df19c3ad?w=900&h=900&fit=crop',
  Cameras: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900&h=900&fit=crop',
  Electronics: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=900&h=900&fit=crop',
};

export const getInventoryImage = (
  item: Pick<InventoryItem, 'category' | 'vendor' | 'sku'> & { imageUrl?: string | null },
) => {
  // A real uploaded image always wins over the category placeholder.
  const uploaded = resolveMediaUrl(item.imageUrl);
  if (uploaded) {
    return uploaded;
  }

  if (PRODUCT_IMAGES[item.category]) {
    return PRODUCT_IMAGES[item.category];
  }

  const vendorKey = Object.keys(PRODUCT_IMAGES).find((key) => item.vendor.toLowerCase().includes(key.toLowerCase()));
  if (vendorKey) {
    return PRODUCT_IMAGES[vendorKey];
  }

  if (item.sku.toLowerCase().includes('test')) {
    return PRODUCT_IMAGES.Accessories;
  }

  return PRODUCT_IMAGES.Electronics;
};

/**
 * Same resolution for an order row. Orders keep a product_id, but the product
 * can be missing (deleted item, or an order placed before the catalogue), so
 * every field here is nullable — fall back on the product name in that case.
 */
export const getOrderProductImage = (order: {
  product_image_url?: string | null;
  product_category?: string | null;
  product_vendor?: string | null;
  product_sku?: string | null;
  product_name?: string | null;
}) =>
  getInventoryImage({
    imageUrl: order.product_image_url,
    category: order.product_category ?? '',
    // Product name is the last hint we have when the item is gone.
    vendor: order.product_vendor ?? order.product_name ?? '',
    sku: order.product_sku ?? '',
  });