import type { Product } from './types';

export const formatPrice = (value: number) => `₹${value.toLocaleString('en-IN')}`;
export const FALLBACK_PRODUCT_IMAGE = '/images/product-placeholder.svg';

/**
 * Ensures any Cloudinary image URL is delivered in optimized WebP format.
 */
export function toWebpUrl(url: string, transform = 'c_limit,w_1200,q_auto,f_webp'): string {
  if (!url) return '';
  if (url.includes('/image/upload/')) {
    if (url.includes('/image/upload/c_') || url.includes('/image/upload/f_') || url.includes('/image/upload/w_')) {
      return url.replace(/\/image\/upload\/[^/]+\//, `/image/upload/${transform}/`);
    }
    return url.replace('/image/upload/', `/image/upload/${transform}/`);
  }
  return url;
}

export function thumbnailUrl(url: string): string {
  return toWebpUrl(url, 'c_fill,w_400,h_500,q_auto,f_webp');
}
export const categoryLabels: Record<string, string> = {
  shirts: 'Shirts', pants: 'Pants', 't-shirts': 'T-Shirts', 'track-pants': 'Track Pants',
  shorts: 'Shorts', hoodies: 'Hoodies', shoes: 'Shoes', watches: 'Watches', accessories: 'Accessories',
};
export const categorySubcategories: Record<string, string[]> = {
  shirts: ['Cotton Shirts', 'Baggy Shirts', 'Party Wear Shirts', 'Linen Shirts', 'Embroidery Design Shirts', 'Body Fit Shirts', 'Trending Shirts'],
  pants: ['Formal Pants', 'Linen Pants', 'Cargo Pants', 'Lycra Pants', 'Baggy Pants', 'Mom Fit Pants', 'Cotton Pants', 'Formal Baggy Pants'],
  't-shirts': ['Printed T-Shirts', 'Oversized T-Shirts', 'Acid Wash T-Shirts', 'Collar T-Shirts'],
  'track-pants': ['All Track Pants'], shorts: ['All Shorts'], hoodies: ['Hoodies'],
  shoes: ['Baggy Style Shoes', 'Formal Shoes', 'Casual Shoes'], watches: ['All Watches'], accessories: ['All Accessories'],
};
export const productCategoryLabels: Record<string, string> = { ...categoryLabels, jeans: 'Pants', cargos: 'Pants' };

export type VisibleCategory = {
  slug: string;
  label: string;
  subcategories: string[];
  count: number;
};

export function matchesCategory(product: Product, categorySlug: string): boolean {
  if (!categorySlug) return true;
  if (categorySlug === 'pants') {
    return product.category === 'jeans' || product.category === 'cargos' || product.category === 'pants';
  }
  return product.category === categorySlug;
}

export function matchesSubcategory(product: Product, categorySlug: string, subcategory: string): boolean {
  if (!matchesCategory(product, categorySlug)) return false;
  if (!subcategory || subcategory.startsWith('All ')) return true;
  const keyword = subcategory.replace(/\b(shirts?|pants|t-shirts|shoes)\b/gi, '').trim().toLowerCase();
  if (!keyword) return true;
  return `${product.name} ${product.description} ${product.category} ${product.subcategory || ''}`
    .toLowerCase()
    .includes(keyword);
}

export function getVisibleCategories(products: Product[]): VisibleCategory[] {
  if (!products.length) return [];

  const result: VisibleCategory[] = [];
  const coveredSlugs = new Set<string>(['jeans', 'cargos']);

  for (const [slug, label] of Object.entries(categoryLabels)) {
    coveredSlugs.add(slug);
    const categoryProducts = products.filter((p) => matchesCategory(p, slug));
    if (categoryProducts.length === 0) continue;

    const definedSubs = categorySubcategories[slug] || [];
    const nonEmptySubs = definedSubs.filter((sub) =>
      categoryProducts.some((p) => matchesSubcategory(p, slug, sub)),
    );

    const extraSubs = new Set<string>();
    for (const p of categoryProducts) {
      const sub = p.subcategory?.trim();
      if (sub && !nonEmptySubs.some((existing) => existing.toLowerCase() === sub.toLowerCase())) {
        extraSubs.add(sub);
      }
    }

    result.push({
      slug,
      label,
      subcategories: [...nonEmptySubs, ...extraSubs],
      count: categoryProducts.length,
    });
  }

  const extraCategoryMap = new Map<string, Product[]>();
  for (const p of products) {
    const slug = p.category?.trim();
    if (!slug || coveredSlugs.has(slug)) continue;
    if (!extraCategoryMap.has(slug)) extraCategoryMap.set(slug, []);
    extraCategoryMap.get(slug)!.push(p);
  }
  for (const [slug, catProducts] of extraCategoryMap.entries()) {
    const subs = [...new Set(catProducts.map((p) => p.subcategory?.trim()).filter((s): s is string => Boolean(s)))];
    const formattedLabel = productCategoryLabels[slug] || slug.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
    result.push({
      slug,
      label: formattedLabel,
      subcategories: subs,
      count: catProducts.length,
    });
  }

  return result;
}
export const readJSON = <T,>(key: string, fallback: T): T => {
  try { const item = localStorage.getItem(key); return item ? JSON.parse(item) as T : fallback; }
  catch { return fallback; }
};
