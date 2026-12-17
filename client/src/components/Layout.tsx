import { ReactNode, useState, useRef, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { ShoppingCart, Menu, X, Wine, Bot, UserCircle, ChevronDown, Tag, Sun, Moon } from "lucide-react";
import { PROMOTIONS } from "@/pages/PromotionPage";
import { useCart } from "./CartContext";
import { useAuth } from "./AuthContext";
import tcLogo from "@/assets/tc-logo.jpg";
import { ChristmasHat, isChristmasSeason } from "@/components/Christmas";

// Full text shown on desktop; short version on mobile (never wraps)
const BANNER_MESSAGES = [
  {
    full: "根據香港法律，不得在業務過程中，向未成年人售賣或供應令人醒醉的酒類。 Under the law of Hong Kong, intoxicating liquor must not be sold or supplied to a minor in the course of business.",
    short: "香港法律：不得向未成年人售酒 · Must not sell alcohol to minors",
  },
  {
    full: "香港地址 HK$1,000 免費送貨 · 澳門地址 HK$2,500 免費送貨",
    short: "香港 HK$1,000 免送 · 澳門 HK$2,500 免送",
  },
];

function TopBanner() {
  const [idx, setIdx] = useState(0);
  const [fade, setFade] = useState(true);
  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % BANNER_MESSAGES.length);
        setFade(true);
      }, 400);
    }, 6000);
    return () => clearInterval(interval);
  }, []);
  const msg = BANNER_MESSAGES[idx];
  return (
    <div
      className="bg-[hsl(355,62%,28%)] text-white text-xs px-4 text-center font-body tracking-wide flex items-center justify-center overflow-hidden"
      style={{ height: 32, minHeight: 32, maxHeight: 32 }}
    >
      <span
        style={{ transition: "opacity 0.4s", opacity: fade ? 1 : 0 }}
        className="whitespace-nowrap overflow-hidden text-ellipsis leading-none"
      >
        {/* Mobile: short text — Desktop: full text */}
        <span className="sm:hidden">{msg.short}</span>
        <span className="hidden sm:inline">{msg.full}</span>
      </span>
    </div>
  );
}

const navLinks: { href: string; label: string; labelZh: string; isGold?: boolean }[] = [
  { href: "/", label: "Home", labelZh: "首頁" },
  { href: "/sommelier", label: "AI Sommelier", labelZh: "蘇文 AI侍酒師" },
  { href: "/new-arrivals", label: "New Arrivals", labelZh: "最新到貨" },
  { href: "/events", label: "Events", labelZh: "活動" },
  { href: "/brands", label: "Brands", labelZh: "品牌" },
  { href: "/wines", label: "Wines", labelZh: "酒款" },
  { href: "/spirits", label: "Spirits & Others", labelZh: "烈酒及其他" },
  // Fine & Rare hidden: { href: "/fine-rare", label: "Fine & Rare", labelZh: "珍稀藏酒", isGold: true },
  { href: "/about", label: "About Us", labelZh: "關於我們" },
  { href: "/blog", label: "Wine Blog", labelZh: "酒識" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { totalItems } = useCart();
  const { member, isLoggedIn } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const promoRef = useRef<HTMLDivElement>(null);
  const promoList = Object.values(PROMOTIONS).filter((p) => !p.hidden);

  // Always collapse the mobile menu (and promo dropdown) after any route change
  useEffect(() => {
    setMenuOpen(false);
    setPromoOpen(false);
  }, [location]);

  // Dark mode toggle — reads system preference, no localStorage
  // Default: always light mode (day mode) regardless of OS setting
  const [darkMode, setDarkMode] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top bar — rotating carousel */}
      <TopBanner />

      {/* Nav */}
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-[hsl(20,12%,8%)/95] backdrop-blur border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" asChild>
            <a className="flex items-center gap-3 shrink-0">
              <span className="relative inline-flex">
                <img
                  src={tcLogo}
                  alt="Terroir & Craft 天地人酒業"
                  className="h-11 xl:h-14 w-auto object-contain"
                />
                {isChristmasSeason() && <ChristmasHat />}
              </span>
            </a>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-0 flex-nowrap">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} asChild>
                <a
                  className={`px-1.5 xl:px-2.5 py-1.5 rounded-md text-[11px] xl:text-xs font-medium font-body transition-colors whitespace-nowrap ${
                    link.isGold
                      ? location === link.href
                        ? "text-amber-600 bg-amber-500/10 font-semibold"
                        : "text-amber-600/80 hover:text-amber-600 hover:bg-amber-500/8 font-semibold"
                      : location === link.href
                        ? "text-[hsl(355,62%,28%)] bg-[hsl(355,62%,28%)]/8"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  data-testid={`nav-${link.label.toLowerCase().replace(/\s/g, "-")}`}
                >
                  {link.label}
                  {link.href === "/sommelier" && (
                    <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[hsl(355,62%,28%)] text-white uppercase tracking-wide">
                      AI
                    </span>
                  )}
                </a>
              </Link>
            ))}

            {/* Promotions Dropdown */}
            {promoList.length > 0 && (
              <div className="relative" ref={promoRef}>
                <button
                  onClick={() => setPromoOpen(o => !o)}
                  onBlur={(e) => { if (!promoRef.current?.contains(e.relatedTarget as Node)) setPromoOpen(false); }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium font-body transition-colors whitespace-nowrap ${
                    location.startsWith('/promotions')
                      ? "text-red-600 bg-red-500/10 font-semibold"
                      : "text-red-600/80 hover:text-red-600 hover:bg-red-500/8 font-semibold"
                  }`}
                  data-testid="nav-promotions"
                >
                  <Tag className="w-3.5 h-3.5" />
                  Promotions
                  <ChevronDown className={`w-3 h-3 transition-transform ${promoOpen ? 'rotate-180' : ''}`} />
                </button>

                {promoOpen && (
                  <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-[hsl(20,12%,10%)] border border-border rounded-xl shadow-xl overflow-hidden z-50">
                    {promoList.map(promo => (
                      <Link key={promo.id} href={`/promotions/${promo.id}`} asChild>
                        <a
                          onClick={() => setPromoOpen(false)}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-muted transition-colors"
                        >
                          <Tag className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-body text-sm font-semibold text-foreground">{promo.title}</p>
                            <p className="font-body text-xs text-muted-foreground">{promo.subtitle}</p>
                          </div>
                        </a>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Dark mode toggle */}
            <button
              onClick={() => setDarkMode(d => !d)}
              className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {/* Member icon */}
            <Link href="/member" asChild>
              <a
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-body font-medium transition-colors ${
                  location === "/member"
                    ? "text-[hsl(355,62%,28%)] bg-[hsl(355,62%,28%)]/8"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
                data-testid="nav-member"
              >
                <UserCircle className="w-4 h-4" />
                {isLoggedIn
                  ? <span className="hidden sm:inline text-xs">{member?.points.toLocaleString()} pts</span>
                  : <span className="hidden sm:inline text-xs">Login</span>
                }
              </a>
            </Link>
            {/* Cart */}
            <Link href="/cart" asChild>
              <a className="relative p-2 rounded-md hover:bg-muted transition-colors" data-testid="nav-cart">
                <ShoppingCart className="w-5 h-5 text-foreground" />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[hsl(355,62%,28%)] text-white text-[10px] flex items-center justify-center font-bold">
                    {totalItems > 9 ? "9+" : totalItems}
                  </span>
                )}
              </a>
            </Link>

            {/* Mobile menu toggle */}
            <button
              className="md:hidden p-2 rounded-md hover:bg-muted"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
              data-testid="nav-mobile-menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-border bg-background px-4 py-3 flex flex-col gap-1 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} asChild>
                <a
                  className={`flex items-center justify-between px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                    link.isGold
                      ? location === link.href
                        ? "text-amber-600 bg-amber-500/10 font-semibold"
                        : "text-amber-600/80 hover:bg-amber-500/8 font-semibold"
                      : location === link.href
                        ? "text-[hsl(355,62%,28%)] bg-[hsl(355,62%,28%)]/8"
                        : "text-foreground hover:bg-muted"
                  }`}
                  onClick={() => setMenuOpen(false)}
                  onClickCapture={() => setMenuOpen(false)}
                >
                  <span>{link.label}</span>
                  <span className={`text-xs ${link.isGold ? "text-amber-500/60" : "text-muted-foreground"}`}>{link.labelZh}</span>
                </a>
              </Link>
            ))}
            {/* Promotions in mobile */}
            {promoList.map(promo => (
              <Link key={promo.id} href={`/promotions/${promo.id}`} asChild>
                <a
                  className="flex items-center justify-between px-4 py-3 rounded-md text-sm font-medium transition-colors text-red-600/90 hover:bg-red-500/8 font-semibold"
                  onClick={() => setMenuOpen(false)}
                  onClickCapture={() => setMenuOpen(false)}
                >
                  <span className="flex items-center gap-2"><Tag className="w-3.5 h-3.5" />{promo.title}</span>
                  <span className="text-xs text-red-400/60">限時優惠</span>
                </a>
              </Link>
            ))}
            {/* Member link in mobile */}
            <Link href="/member" asChild>
              <a
                className={`flex items-center justify-between px-4 py-3 rounded-md text-sm font-medium transition-colors ${
                  location === "/member"
                    ? "text-[hsl(355,62%,28%)] bg-[hsl(355,62%,28%)]/8"
                    : "text-foreground hover:bg-muted"
                }`}
                onClick={() => setMenuOpen(false)}
                  onClickCapture={() => setMenuOpen(false)}
              >
                <span>{isLoggedIn ? member?.name : "Login / Register"}</span>
                <span className="text-xs text-muted-foreground">{isLoggedIn ? `${member?.points} pts` : "會員"}</span>
              </a>
            </Link>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[hsl(20,12%,10%)] text-white/80 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <img src={tcLogo} alt="Terroir & Craft" className="h-9 w-auto mb-4 brightness-200 contrast-50" />
              <p className="text-sm text-white/60 leading-relaxed">
                天地人酒業<br />
                Premium wine importer,<br />
                Hong Kong & Macau.
              </p>
            </div>

            {/* Quick links */}
            <div>
              <h4 className="font-display font-semibold text-white mb-3 text-base">Explore</h4>
              <ul className="space-y-2 text-sm">
                {[
                  { href: "/wines", label: "Our Wines 酒款" },
                  { href: "/spirits", label: "Spirits & Others 烈酒及其他" },
                  { href: "/brands", label: "Brands 品牌" },
                  { href: "/sommelier", label: "AI Sommelier" },
                  { href: "/about", label: "About Us 關於" },
                  { href: "/blog", label: "Wine Blog 酒識" },
                ].map(l => (
                  <li key={l.href}>
                    <Link href={l.href} asChild>
                      <a className="text-white/60 hover:text-white transition-colors">{l.label}</a>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-display font-semibold text-white mb-3 text-base">Contact</h4>
              <ul className="space-y-2 text-sm text-white/60">
                <li>📞 <a href="tel:+85229818868" className="hover:text-white transition-colors">+852 2981 8868</a></li>
                <li>✉️ <a href="mailto:eshop@terroirandcraft.com" className="hover:text-white transition-colors">eshop@terroirandcraft.com</a></li>
                <li className="leading-relaxed">📍 Room 509, 5/F, Seaview Centre,<br />139 Hoi Bun Road, Kwun Tong</li>
              </ul>
            </div>

            {/* Social */}
            <div>
              <h4 className="font-display font-semibold text-white mb-3 text-base">Follow Us</h4>
              <a
                href="https://www.instagram.com/terroirandcraft"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-white/60 hover:text-pink-400 transition-colors"
                data-testid="social-instagram"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 shrink-0">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span className="text-sm">Instagram</span>
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-white/40">
            <div className="flex flex-wrap items-center gap-3">
              <p>© 2026 Terroir & Craft 天地人酒業. All rights reserved.</p>
              <span className="text-white/20">·</span>
              <Link href="/terms" asChild>
                <a className="hover:text-white/70 transition-colors underline underline-offset-2">Terms & Conditions 服務條款</a>
              </Link>
            </div>
            <a
              href="https://www.perplexity.ai/computer"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white/60 transition-colors"
            >
              Created with Perplexity Computer
            </a>
          </div>
        </div>
      </footer>

      {/* WhatsApp floating button */}
      <a
        href="https://wa.me/85298055609"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact us on WhatsApp"
        className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-14 h-14 rounded-full shadow-lg transition-transform hover:scale-110 active:scale-95"
        style={{ background: "#25D366" }}
      >
        <svg viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg" className="w-8 h-8">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </a>
    </div>
  );
}
