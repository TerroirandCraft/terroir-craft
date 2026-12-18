// ── URL slug utilities ────────────────────────────────────────────────────────
// Converts product IDs and names to SEO-friendly URL slugs.
// e.g. "TCAU-MO0123" → looks up slug map, or falls back to kebab-case name.

/** Generate a clean URL slug from arbitrary text */
export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ñ]/g, 'n')
    .replace(/[ç]/g, 'c')
    .replace(/[ý]/g, 'y')
    .replace(/[œ]/g, 'oe')
    .replace(/[æ]/g, 'ae')
    .replace(/[ß]/g, 'ss')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/** Build a descriptive slug for a product */
export function productSlug(product: { id: string; name: string; vintage?: string; grape?: string }): string {
  // Name already contains brand e.g. "Mollydooker - Carnival of Love"
  const base = product.name.replace(/\s*-\s*/, '-');
  let slug = toSlug(base);
  if (product.vintage && product.vintage !== 'NV' && !slug.includes(product.vintage)) {
    slug = `${slug}-${product.vintage}`;
  }
  return slug;
}

/** Build a brand slug */
export function brandSlug(brand: string): string {
  return toSlug(brand);
}

/** Wine name without a leading brand ("Brand - Name" or "Brand Name"). */
export function wineNameOnly(p: { brand: string; name: string }): string {
  let n = String(p.name || '').trim();
  if (n.includes(' - ')) n = n.split(' - ').slice(1).join(' - ').trim();
  const b = String(p.brand || '').trim();
  if (b && n.toLowerCase().startsWith(b.toLowerCase() + ' ')) n = n.slice(b.length + 1).trim();
  return n;
}

/** " 2022" / " NV" suffix, empty when the name already contains it. */
export function vintageSuffix(p: { name: string; vintage?: string | number | null }): string {
  if (p.vintage === undefined || p.vintage === null || p.vintage === '') return '';
  const v = String(p.vintage);
  const name = String(p.name || '').toLowerCase();
  const vl = v.toLowerCase();
  let i = name.indexOf(vl);
  while (i !== -1) {
    const before = i === 0 ? '' : name[i - 1];
    const after = name[i + vl.length] ?? '';
    if (!/[0-9a-z]/.test(before) && !/[0-9a-z]/.test(after)) return '';
    i = name.indexOf(vl, i + 1);
  }
  return ` ${v}`;
}

/** "Brand Wine Name Vintage" with brand and vintage once each. */
export function productName(p: { brand: string; name: string; vintage?: string | number | null }): string {
  return `${p.brand} ${wineNameOnly(p)}${vintageSuffix(p)}`.trim();
}

/** Build page title for a product */
export function productTitle(p: {
  brand: string; name: string; vintage?: string;
  grape?: string; region?: string; ratings?: { source: string; score: number }[];
}): string {
  // Brand and vintage appear once each, even when the name already has them
  const wineName = wineNameOnly(p);
  const vintage = vintageSuffix(p);
  const varietal = p.grape ? ` — ${p.grape}` : '';
  const region = p.region ? `, ${p.region}` : '';
  const topRating = p.ratings?.[0];
  const ratingPrefix = topRating ? `(${topRating.source}${topRating.score}) ` : '';
  return `${ratingPrefix}${p.brand} ${wineName}${vintage}${varietal}${region} | Terroir & Craft HK`;
}

/** Build meta description for a product */
export function productMetaDesc(p: {
  brand: string; name: string; vintage?: string;
  grape?: string; region?: string; country?: string;
  ratings?: { source: string; score: number }[];
  price?: number;
  exclusive?: boolean | null;
}): string {
  const wineName = wineNameOnly(p);
  const vintage = vintageSuffix(p);
  const region = p.region || p.country || '';
  const varietal = p.grape || '';
  const score = p.ratings?.[0] ? `, ${p.ratings[0].score}pts ${p.ratings[0].source}` : '';
  const price = p.price ? `. HK$${p.price}` : '';
  const agency = p.exclusive === true ? '. Exclusive HK agency' : '';
  return `Buy ${p.brand} ${wineName}${vintage} in Hong Kong. ${region}${varietal ? ' ' + varietal : ''}${score}${agency}${price}. Free delivery over HK$1,000. Terroir & Craft 天地人酒業.`.slice(0, 160);
}

type BrandProduct = { type?: string | null; name?: string; region?: string | null; exclusive?: boolean | null };

/** True only when the product data marks the brand as an exclusive agency (exclusive === true). */
export function isExclusiveBrand(products: BrandProduct[] = []): boolean {
  return products.some((p) => p.exclusive === true);
}

/** Product-type noun for a brand, from its products' types (e.g. Makgeolli, Port, Gin, Whisky). */
export function brandNoun(products: BrandProduct[] = []): string {
  const types = Array.from(new Set(products.map((p) => String(p.type || '').trim()).filter(Boolean)));
  if (types.length === 1) {
    const t = types[0];
    if (t === 'Makgeolli') return 'Makgeolli';
    if (t === 'Gin') return 'Gin';
    if (t === 'Whisky') return 'Whisky';
    if (t === 'Champagne') return 'Champagne';
    if (t === 'Supplement') return '';
    if (t === 'Fortified') return products.every((p) => /\bport\b|\blbv\b/i.test(String(p.name || ''))) ? 'Port' : 'Fortified Wine';
    if (t === 'Sparkling') return 'Sparkling Wine';
  }
  return 'Wines';
}

/** Build page title for a brand page. "Exclusive HK Agency" only when the product data says so. */
export function brandTitle(brand: string, products: BrandProduct[] = []): string {
  const noun = brandNoun(products);
  const name = noun && !brand.toLowerCase().includes(noun.toLowerCase()) ? `${brand} ${noun}` : brand;
  return isExclusiveBrand(products)
    ? `${name} — Exclusive HK Agency | Terroir & Craft`
    : `${name} Hong Kong | Terroir & Craft`;
}

/** Build meta description for a brand page. */
export function brandMetaDesc(brand: string, products: BrandProduct[] = []): string {
  const noun = brandNoun(products) || 'products';
  const what = noun === 'Wines' ? 'wines' : noun;
  const name = brand.toLowerCase().includes(what.toLowerCase()) ? brand : `${brand} ${what}`;
  return isExclusiveBrand(products)
    ? `${name} in Hong Kong from Terroir & Craft — exclusive HK agency. Shop ${brand} online with free delivery over HK$1,000.`
    : `${name} available in Hong Kong from Terroir & Craft. Shop ${brand} online with free delivery over HK$1,000.`;
}

/** Build page title for occasion pages */
export function occasionTitle(occasion: string): string {
  const labels: Record<string, string> = {
    gifts: 'Wine Gifts Hong Kong 送禮之選',
    easyreds: 'Easy Drinking Red Wine HK',
    staffpicks: 'Staff Picks — Curated Wine Selection HK',
    bbq: 'BBQ Wine Pairing HK 燒烤配酒',
    hotpot: 'Hotpot Wine Pairing HK 打邊爐配酒',
    new_arrivals: 'New Arrivals — Latest Wines HK',
    champagne: 'Champagne Hong Kong — Buy Online',
  };
  return `${labels[occasion] || occasion} — Curated Selection | Terroir & Craft`;
}

/** Items that live only on a promotion page (e.g. 1990s Italia) and must not create or fill Brand pages. */
export function isPromoOnlyItem(p: any): boolean {
  return p?.promotion === 'italia1990s' || (Array.isArray(p?.promotions) && p.promotions.includes('italia1990s'));
}
