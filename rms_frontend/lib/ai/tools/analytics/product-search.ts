/**
 * Product Search Tool Connector
 * Queries inventory products from Django backend (/api/inventory/products/?search=...)
 */

const BACKEND_BASE_URL = process.env.INTERNAL_BACKEND_URL || process.env.NEXT_PUBLIC_BASEURL?.replace(/\/api\/?$/, '') || 'http://127.0.0.1:8000';

export interface ProductItem {
  id: number | string;
  name: string;
  sku: string;
  barcode?: string;
  category_name?: string;
  selling_price: number;
  cost_price?: number;
  stock_quantity: number;
  image?: string | null;
  variations_count?: number;
  total_sales?: number;
  quantity_sold?: number;
}

export interface ProductSearchResult {
  query: string;
  count: number;
  products: ProductItem[];
}

export function resolveProductImage(productName: string, existingImage?: string | null, category?: string): string {
  // If it's already a valid local static image from /products/
  if (existingImage && existingImage.startsWith('/products/')) {
    return existingImage;
  }
  // If it's a real external web image (not our local /media/ path which lacks files in dev)
  if (existingImage && existingImage.startsWith('http') && !existingImage.includes('/media/')) {
    return existingImage;
  }

  const nameLower = (productName || '').toLowerCase();
  const catLower = (category || '').toLowerCase();
  const imgLower = (existingImage || '').toLowerCase();
  const combined = `${nameLower} ${catLower} ${imgLower}`;

  // Striped apparel & Drop shoulders & Color Variants
  if (combined.includes('pink') && (combined.includes('stripe') || combined.includes('drop') || combined.includes('t-shirt'))) {
    return '/products/polo-pink.jpg';
  }
  if (combined.includes('green') && (combined.includes('stripe') || combined.includes('shirt') || combined.includes('t-shirt'))) {
    return '/products/green-vertical-striped-shirt.jpg';
  }
  if (combined.includes('orange') && combined.includes('stripe')) {
    return '/products/orange-striped-sleeve-tshirt.jpg';
  }
  if (combined.includes('teal')) {
    return '/products/striped-t-shirt.png';
  }
  if (combined.includes('burgundy') || (combined.includes('red') && combined.includes('stripe'))) {
    return '/products/red-checkered-flannel-shirt.jpg';
  }
  if (combined.includes('navy') || (combined.includes('blue') && combined.includes('stripe'))) {
    return '/products/vertical-striped-shirt.jpg';
  }
  if (combined.includes('drop shoulder') || (combined.includes('stripe') && combined.includes('t-shirt'))) {
    return '/products/striped-t-shirt.png';
  }
  if (combined.includes('multi-stripe') || combined.includes('baseball') || combined.includes('streetwear')) {
    return '/products/black-striped-baseball-tshirt.jpg';
  }
  if (combined.includes('vertical') && combined.includes('stripe')) {
    return '/products/vertical-striped-shirt.jpg';
  }
  if (combined.includes('stripe')) {
    return '/products/striped-black-tee.jpg';
  }

  // Polos
  if (combined.includes('pink')) {
    return '/products/pink-polo-shirt.jpg';
  }
  if (combined.includes('polo')) {
    return '/products/polo-blue.jpg';
  }

  // Checks & Flannel & Casual Shirts
  if (nameLower.includes('flannel') || (nameLower.includes('red') && nameLower.includes('check'))) {
    return '/products/red-checkered-flannel-shirt.jpg';
  }
  if (nameLower.includes('check') || nameLower.includes('export') || nameLower.includes('plaid')) {
    return '/products/checkered-shirt.jpg';
  }
  if (nameLower.includes('formal') || catLower.includes('formal')) {
    return '/products/formal-business-attire.jpg';
  }

  // Graphic Tees & Colors
  if (nameLower.includes('gradient') || nameLower.includes('courage') || nameLower.includes('graphic')) {
    return '/products/gradient-graphic-tshirt.jpg';
  }
  if (nameLower.includes('orange') && (nameLower.includes('tee') || nameLower.includes('t-shirt'))) {
    return '/products/orange-courage-graphic-tshirt.jpg';
  }
  if (nameLower.includes('crew neck') || nameLower.includes('t-shirt') || nameLower.includes('tee') || catLower.includes('t-shirt') || catLower.includes('shirt')) {
    return '/products/black-t-shirt.png';
  }

  // Bottoms & Jeans
  if (nameLower.includes('black') && (nameLower.includes('jean') || nameLower.includes('denim'))) {
    return '/products/black-jeans.png';
  }
  if (nameLower.includes('jean') || nameLower.includes('denim') || catLower.includes('jean') || catLower.includes('denim')) {
    return '/products/classic-blue-jeans.png';
  }
  if (nameLower.includes('denim short') || (nameLower.includes('short') && nameLower.includes('denim'))) {
    return '/products/denim-shorts.png';
  }
  if (nameLower.includes('half pant') || nameLower.includes('short') || nameLower.includes('bermuda') || catLower.includes('pant')) {
    return '/products/blue-bermuda-shorts.jpg';
  }
  if (nameLower.includes('sweatpant') || nameLower.includes('trowser') || nameLower.includes('jogger') || catLower.includes('trowser')) {
    return '/products/athletic-gym-wear.jpg';
  }

  // Traditional & Occasion
  if (nameLower.includes('panjabi') || nameLower.includes('kurta') || catLower.includes('panjabi') || catLower.includes('hawei')) {
    return '/products/casual-fashion-style.png';
  }
  if (nameLower.includes('party') || nameLower.includes('evening')) {
    return '/products/party-evening-wear.jpg';
  }

  return '/products/casual-fashion-style.png';
}

export async function tool_search_products(
  params: {
    query: string;
    category?: string;
    limit?: number;
  },
  authToken?: string
): Promise<ProductSearchResult> {
  const query = params.query?.trim() || '';
  const limit = params.limit || 6;

  const url = `${BACKEND_BASE_URL}/api/inventory/products/?search=${encodeURIComponent(query)}`;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Internal-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'torongo-rms-internal-service-secret-2026-key',
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    } else {
      headers['Authorization'] = `Bearer ${process.env.INTERNAL_SERVICE_KEY || 'torongo-rms-internal-service-secret-2026-key'}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      console.warn(`[ProductSearch] Backend returned ${res.status} for ${url}`);
      return { query, count: 0, products: [] };
    }

    const data = await res.json();
    const rawList: any[] = Array.isArray(data) ? data : data.results || [];

    const formatted: ProductItem[] = rawList.slice(0, limit).map((p: any) => {
      // Determine category
      const categoryName = p.category_name || (typeof p.category === 'object' ? p.category?.name : p.category) || 'Apparel';

      // Determine clean image URL across direct, variation, and gallery images
      let img = p.image || p.image_url || p.first_variation_image || null;
      if (!img && Array.isArray(p.galleries) && p.galleries.length > 0) {
        const firstGal = p.galleries[0];
        if (firstGal.images && Array.isArray(firstGal.images) && firstGal.images.length > 0) {
          img = firstGal.images[0].image || firstGal.images[0].image_url;
        } else if (firstGal.image) {
          img = firstGal.image;
        }
      }
      if (!img && Array.isArray(p.variations) && p.variations.length > 0) {
        const firstVarWithImg = p.variations.find((v: any) => v.image);
        if (firstVarWithImg) img = firstVarWithImg.image;
      }

      // Always resolve to a guaranteed, beautiful local apparel image
      img = resolveProductImage(p.name, img, categoryName);

      return {
        id: p.id,
        name: p.name || 'Unnamed Product',
        sku: p.sku || `SKU-${p.id}`,
        barcode: p.barcode || '',
        category_name: categoryName,
        selling_price: Number(p.selling_price || p.price || 0),
        cost_price: Number(p.cost_price || 0),
        stock_quantity: Number(p.stock_quantity ?? p.total_stock ?? 0),
        image: img,
        variations_count: Array.isArray(p.variations) ? p.variations.length : 0,
      };
    });

    return {
      query,
      count: formatted.length,
      products: formatted,
    };
  } catch (err: any) {
    console.error('[ProductSearch] Error searching products:', err.message);
    return { query, count: 0, products: [] };
  }
}
