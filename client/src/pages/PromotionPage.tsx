import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, Star, ChevronRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/products";
import { formatPrice } from "@/lib/products";
import { useCart } from "@/components/CartContext";
import { useToast } from "@/hooks/use-toast";
import { API_BASE, apiRequest } from "@/lib/queryClient";

// ── Promotion definitions ─────────────────────────────────────────────────────
export const PROMOTIONS: Record<string, {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tag: string;
  endDate?: string;
  hidden?: boolean;
  heroGradient: string;
  accentColor: string;
}> = {
  // NOTE: newest promotion goes FIRST — this order drives the Promotions dropdown / mobile menu
  realm2026: {
    id: "realm2026",
    title: "REALM CELLARS",
    subtitle: "Napa Valley · Stags Leap District · Est. 2002",
    description: "Craft and culture over cult. Nine Realm Cellars wines at exclusive Terroir & Craft offer prices — The Bard, The Moonracer, Houyi Vineyard and Farella Vineyard 2023 (James Suckling 100 pts), plus Precious Twin Rosé and Fidelio Sauvignon Blanc 2025. Scores up to 99 from Jeb Dunnuck and 98 from The Wine Advocate.",
    tag: "New Arrivals · Exclusive Offer",
    heroGradient: "linear-gradient(135deg, hsl(30,15%,6%) 0%, hsl(32,28%,11%) 45%, hsl(355,45%,14%) 100%)",
    accentColor: "hsl(40, 65%, 55%)",
  },
  italia1990s: {
    id: "italia1990s",
    title: "1990s ITALIA",
    subtitle: "意大利陳年酒節 · Italian Cellar Selection 1990–1999",
    description: "16 cellar-aged Italian reds from 1990 to 1999 — Barolo and Barbaresco from Piedmont, Brunello and Super Tuscans from Tuscany, plus a 1990 Merlot from Collio. Bottles aged 27 to 36 years, with scores up to 99 from The Wine Advocate. 搵番支你出世嗰年嘅酒。",
    tag: "Cellar-Aged · Exclusive Offer",
    heroGradient: "linear-gradient(135deg, hsl(350,70%,9%) 0%, hsl(355,62%,16%) 45%, hsl(30,35%,12%) 100%)",
    accentColor: "hsl(42, 70%, 60%)",
  },
  weekly: {
    id: "weekly",
    title: "WEEKLY OFFER",
    subtitle: "每週精選優惠 · New Offers Every Week",
    description: "Hand-picked wines at special prices, refreshed every week.",
    tag: "Weekly Offer",
    heroGradient: "linear-gradient(135deg, hsl(355,65%,10%) 0%, hsl(20,35%,14%) 100%)",
    accentColor: "hsl(40, 85%, 58%)",
  },
  saintcosme2024: {
    id: "saintcosme2024",
    title: "CHÂTEAU DE SAINT COSME",
    subtitle: "2024 Vintage — Gigondas · Southern Rhône · Est. 1490",
    description: "Founded in 1490, Château de Saint Cosme is one of France's most historic estates. From the same Gallo-Roman cellars that have stood for 2,000 years, 15th-generation Louis Barruol crafts biodynamic Gigondas that has earned the only perfect 100-point score in the appellation's history. Exclusive offer across the full range — from the famous 神之水滴 Les Deux Albion to the legendary single vineyards Le Poste, Le Claux and Hominis Fides.",
    tag: "Exclusive Offer",
    heroGradient: "linear-gradient(135deg, hsl(355,65%,10%) 0%, hsl(20,35%,14%) 40%, hsl(355,55%,16%) 100%)",
    accentColor: "hsl(38, 72%, 52%)",
  },
  winenow2026: {
    id: "winenow2026",
    title: "WINENOW FAIR 2026",
    subtitle: "Exclusive Fair Offer · Mollydooker · Saint Cosme · Morey-Coffinet · Realm · Kopke & more",
    description: "Special offer prices exclusively for Winenow Fair 2026. Spanning Australia, France, Portugal and beyond — 19 hand-selected wines from our finest producers at exceptional fair prices. Stock is limited and available while supplies last.",
    tag: "Winenow Fair 2026",
    heroGradient: "linear-gradient(135deg, hsl(220,60%,10%) 0%, hsl(200,40%,14%) 40%, hsl(220,55%,18%) 100%)",
    accentColor: "hsl(48, 90%, 58%)",
  },
};

// Realm Cellars: group by wine series, in this order
const REALM_SERIES_ORDER = [
  "Entry · Rosé & Sauvignon Blanc",
  "The Bard · Proprietary Blend",
  "The Moonracer · Stags Leap District",
  "Houyi Vineyard · Pritchard Hill",
  "Farella Vineyard · Coombsville",
  "Beckstoffer Dr. Crane · St. Helena",
  "Hartwell XX · Flagship",
];
function realmSeries(name: string): string {
  if (name.includes("Bard")) return REALM_SERIES_ORDER[1];
  if (name.includes("Moonracer")) return REALM_SERIES_ORDER[2];
  if (name.includes("Houyi")) return REALM_SERIES_ORDER[3];
  if (name.includes("Farella")) return REALM_SERIES_ORDER[4];
  if (name.includes("Dr. Crane")) return REALM_SERIES_ORDER[5];
  if (name.includes("Hartwell")) return REALM_SERIES_ORDER[6];
  return REALM_SERIES_ORDER[0];
}

// 1990s Italia: group by region
const ITALIA_GROUPS = ["Piedmont · 皮埃蒙特", "Tuscany · 托斯卡納", "Collio · 科利奧"];
function italiaGroup(region?: string): string {
  const r = region || "";
  if (r.includes("Piedmont")) return ITALIA_GROUPS[0];
  if (r.includes("Tuscany")) return ITALIA_GROUPS[1];
  return ITALIA_GROUPS[2];
}

// ── Score Badge ───────────────────────────────────────────────────────────────
function ScoreBadge({ source, score }: { source: string; score: number }) {
  const colors: Record<string, string> = {
    WA: "bg-red-900/80 text-red-100 border-red-700/50",
    JS: "bg-amber-900/80 text-amber-100 border-amber-700/50",
    JR: "bg-emerald-900/80 text-emerald-100 border-emerald-700/50",
    AG: "bg-rose-900/80 text-rose-100 border-rose-700/50",
  };
  const label: Record<string, string> = { AG: "Vinous" };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-body font-bold border ${colors[source] || "bg-gray-800 text-gray-200 border-gray-600"}`}>
      {label[source] || source} {score}
    </span>
  );
}

// ── Wine Card for Promotion ───────────────────────────────────────────────────
function PromoWineCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { toast } = useToast();
  const savings = product.price - (product.promo_price ?? product.price);
  const savingsPct = Math.round((savings / product.price) * 100);

  // Live stock from the Item Master Google Sheet (via /api/stock)
  const { data: stockMap = {} } = useQuery<Record<string, "in_stock" | "out_of_stock">>({
    queryKey: ["/api/stock"],
    queryFn: () => apiRequest("GET", "/api/stock").then(r => r.json()),
    staleTime: 15 * 60 * 1000,
  });
  const outOfStock = stockMap[product.id] === "out_of_stock";

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCart(product, 1);
    toast({ title: "Added to cart", description: `${product.name.split(" - ")[1] || product.name} × 1` });
  };

  return (
    <Link href={`/wines/${product.id}`} asChild>
      <a className="group bg-white hover:bg-gray-50 border border-gray-100 hover:border-gray-200 hover:shadow-md rounded-2xl overflow-hidden transition-all duration-300 flex flex-col">
        {/* Image */}
        <div className="relative h-52 flex items-center justify-center bg-black/20 overflow-hidden">
          {product.image_url ? (
            <img
              src={product.image_url.startsWith('/') ? `${API_BASE}${product.image_url}` : product.image_url}
              alt={product.name}
              className="h-48 w-28 object-contain group-hover:scale-105 transition-transform duration-500 drop-shadow-2xl"
            />
          ) : (
            <div className="w-16 h-40 bg-gray-100 rounded" />
          )}
          {/* SALE badge */}
          {product.promo_price && (
            <div className="absolute top-3 right-3 bg-red-500 text-white text-[10px] font-body font-bold px-2 py-1 rounded-full">
              -{savingsPct}%
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4 flex flex-col flex-1">
          {/* Region */}
          <p className="font-body text-[10px] text-gray-400 uppercase tracking-widest mb-1">{product.region} · {product.vintage}</p>

          {/* Name */}
          <h3 className="font-display text-sm font-medium text-gray-900 leading-snug mb-2 line-clamp-2 group-hover:text-amber-700 transition-colors">
            {product.name.replace("Bordeaux 2022 - ", "").replace(product.brand + " - ", "")}
          </h3>

          {/* Grape */}
          {product.grape && (
            <p className="font-body text-[10px] text-gray-400 mb-2 line-clamp-1">{product.grape}</p>
          )}

          {/* Scores */}
          {product.ratings && product.ratings.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {(product.ratings as any[]).map((r: any) => (
                <ScoreBadge key={r.source} source={r.source} score={r.score} />
              ))}
            </div>
          )}

          {/* Price */}
          <div className="mt-auto flex items-end justify-between gap-2">
            <div>
              {product.promo_price ? (
                <>
                  <p className="font-display text-lg font-bold text-red-400 leading-none">
                    {formatPrice(product.promo_price)}
                  </p>
                  <p className="font-body text-xs text-gray-300 line-through leading-none mt-0.5">
                    {formatPrice(product.price)}
                  </p>
                </>
              ) : (
                <p className="font-display text-lg font-bold text-gray-900">{formatPrice(product.price)}</p>
              )}
            </div>
            {outOfStock ? (
              <span className="text-[10px] font-body text-gray-400 font-medium shrink-0">Out of Stock</span>
            ) : (
              <Button
                size="sm"
                onClick={handleAdd}
                className="bg-amber-600 hover:bg-amber-500 text-white h-8 px-3 text-xs font-body shrink-0"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </a>
    </Link>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function PromotionPage() {
  const params = useParams<{ id: string }>();
  const promoId = params.id || "weekly";
  const promo = PROMOTIONS[promoId]?.hidden ? undefined : PROMOTIONS[promoId];

  const { data: allProducts = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const promoWines = allProducts.filter(
    (p: any) => p.promotion === promoId || (Array.isArray(p.promotions) && p.promotions.includes(promoId))
  );

  // Group by brand (Winenow), series (Realm) or region (others)
  const byGroup: Record<string, Product[]> = {};
  promoWines.forEach(w => {
    const key =
      promoId === "weekly" ? "This Week's Picks · 本週精選"
      : promoId === "winenow2026" ? (w as any).brand || "Other"
      : promoId === "realm2026" ? realmSeries(w.name)
      : promoId === "italia1990s" ? italiaGroup((w as any).region)
      : (w as any).region || "Other";
    if (!byGroup[key]) byGroup[key] = [];
    byGroup[key].push(w);
  });
  // Newest vintage first inside each Realm series
  if (promoId === "realm2026") {
    Object.values(byGroup).forEach(list =>
      list.sort((a, b) => Number((b as any).vintage) - Number((a as any).vintage) || b.price - a.price)
    );
  }

  // 1990s Italia: oldest vintage first inside each region
  if (promoId === "italia1990s") {
    Object.values(byGroup).forEach(list =>
      list.sort((a, b) => Number((a as any).vintage) - Number((b as any).vintage) || a.price - b.price)
    );
  }

  // Weekly Offer: biggest discount first
  if (promoId === "weekly") {
    const pct = (p: any) => p.promo_price ? (p.price - p.promo_price) / p.price : 0;
    Object.values(byGroup).forEach(list => list.sort((a, b) => pct(b) - pct(a)));
  }

  // Region order for Bordeaux
  const regionOrder = promoId === "realm2026"
    ? REALM_SERIES_ORDER
    : promoId === "italia1990s"
    ? ITALIA_GROUPS
    : ["Saint-Estèphe", "Pessac-Léognan", "Saint-Julien", "Margaux", "Pomerol", "Pauillac", "Bordeaux"];
  const sortedGroups = Object.keys(byGroup).sort((a, b) => {
    const ia = regionOrder.indexOf(a), ib = regionOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  if (!promo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="font-display text-2xl text-muted-foreground">Promotion not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">

      {promoId === "weekly" ? (
        <>
          {/* ── Weekly Offer banner ── */}
          <div style={{ background: "#12060a" }}>
            <picture>
              <source media="(min-width: 1024px)" srcSet={`${API_BASE}/weekly-offer-desktop.jpg?v=3`} />
              <img
                src={`${API_BASE}/weekly-offer-mobile.jpg?v=3`}
                alt="Weekly Offer · 每週精選優惠"
                className="block w-full h-auto mx-auto"
                style={{ maxWidth: 1920 }}
              />
            </picture>
          </div>

          {/* ── Free gift strip ── */}
          <div style={{ background: "linear-gradient(135deg, hsl(355,65%,10%) 0%, hsl(20,35%,12%) 100%)" }}>
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
              <img
                src={`${API_BASE}/weekly/lascombes.png?v=2`}
                alt="Château Lascombes 2017"
                className="h-40 w-auto object-contain shrink-0 drop-shadow-2xl"
              />
              <div className="text-center sm:text-left">
                <span className="inline-block font-body text-[10px] font-bold tracking-[0.25em] uppercase px-3 py-1 rounded-full mb-3"
                  style={{ background: promo.accentColor, color: "hsl(355,65%,14%)" }}>
                  Free Gift · 免費贈送
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-light text-white leading-snug">
                  購買指定酒款滿 <span style={{ color: promo.accentColor }}>HK$1,500</span> 即送 Château Lascombes 2017
                </h2>
                <p className="font-body text-sm text-white/65 mt-2">
                  Margaux · Grand Cru Classé · 價值 HK$600 · Free bottle when you spend HK$1,500 on the selected Weekly Offer wines below
                </p>
              </div>
            </div>
          </div>
        </>
      ) : promoId === "realm2026" ? (
        <div style={{ background: "#120d0a" }}>
          <h1 className="sr-only">Realm Cellars 新貨到港 · 專屬優惠價</h1>
          <picture>
            <source media="(min-width: 1024px)" srcSet={`${API_BASE}/realm2026-desktop.jpg?v=1`} />
            <img
              src={`${API_BASE}/realm2026-mobile.jpg?v=1`}
              alt="Realm Cellars 新貨到港 · 專屬優惠價"
              className="block w-full h-auto mx-auto"
              style={{ maxWidth: 1920 }}
            />
          </picture>
        </div>
      ) : promoId === "italia1990s" ? (
        <div style={{ background: "#1a0509" }}>
          <h1 className="sr-only">1990s Italia 意大利陳年酒節</h1>
          <picture>
            <source media="(min-width: 1024px)" srcSet={`${API_BASE}/italia1990s-desktop.jpg?v=3`} />
            <img
              src={`${API_BASE}/italia1990s-mobile.jpg?v=3`}
              alt="1990s Italia 意大利陳年酒節 · 擺咗三十年，終於飲得"
              className="block w-full h-auto mx-auto"
              style={{ maxWidth: 1920 }}
            />
          </picture>
        </div>
      ) : (
      <div
        className="relative overflow-hidden"
        style={{ background: promo.heroGradient, minHeight: "420px" }}
      >
        {/* Decorative vine/pattern overlay */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M30 0 C30 0 45 15 45 30 C45 45 30 60 30 60 C30 60 15 45 15 30 C15 15 30 0 30 0Z'/%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: "60px 60px",
        }} />

        {/* Floating bottle images */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 overflow-hidden opacity-20 pointer-events-none hidden lg:block">
          <div className="flex gap-4 h-full items-end pb-8 pr-8">
            {promoWines.slice(0, 5).map((w, i) => (
              w.image_url && (
                <img
                  key={w.id}
                  src={w.image_url.startsWith('/') ? `${API_BASE}${w.image_url}` : w.image_url}
                  alt=""
                  className="h-64 w-auto object-contain drop-shadow-2xl"
                  style={{ transform: `rotate(${(i - 2) * 3}deg) translateY(${i % 2 === 0 ? '0' : '20px'})` }}
                />
              )
            ))}
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 mb-6">
            <Tag className="w-3.5 h-3.5" style={{ color: promo.accentColor }} />
            <span className="font-body text-xs tracking-[0.3em] uppercase font-semibold" style={{ color: promo.accentColor }}>
              {promo.tag}
            </span>
          </div>

          {/* Title */}
          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-light text-white mb-4 leading-none tracking-tight">
            {promo.title}
          </h1>
          <p className="font-body text-white/60 text-sm md:text-base tracking-widest uppercase mb-6">
            {promo.subtitle}
          </p>
          <p className="font-body text-white/70 text-sm md:text-base max-w-xl leading-relaxed mb-8">
            {promo.description}
          </p>

          {/* Stats */}
          <div className="flex flex-wrap gap-6">
            <div>
              <p className="font-display text-3xl font-light text-white">{promoWines.length}</p>
              <p className="font-body text-xs text-white/50 uppercase tracking-widest">Selected Wines</p>
            </div>
            {promo.endDate && (
              <div className="border-l border-white/20 pl-6">
                <p className="font-display text-3xl font-light text-white">
                  {new Date(promo.endDate).toLocaleDateString('en-HK', { day: 'numeric', month: 'short' })}
                </p>
                <p className="font-body text-xs text-white/50 uppercase tracking-widest">Offer Ends</p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* ── Wine Grid by Brand/Region ── */}
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">

          {sortedGroups.map(group => (
            <div key={group} className="mb-14">
              {/* Group header */}
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px flex-1 bg-gray-200" />
                <h2 className="font-display text-lg font-light text-gray-500 tracking-widest uppercase">
                  {group}
                </h2>
                <div className="h-px flex-1 bg-gray-200" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {byGroup[group].map(w => (
                  <PromoWineCard key={w.id} product={w} />
                ))}
              </div>
            </div>
          ))}

          {promoWines.length === 0 && (
            <div className="text-center py-24">
              <p className="font-body text-gray-400">No wines available for this promotion.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer CTA ── */}
      <div className="bg-gray-50 border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="font-body text-gray-400 text-sm mb-4">
            All prices are per bottle · Subject to availability · 香港 HK$1,000 / 澳門 HK$2,500 免費送貨
          </p>
          <Link href="/cart">
            <Button className="bg-amber-600 hover:bg-amber-500 text-white font-body font-semibold h-11 px-8">
              View Cart & Checkout <ChevronRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
