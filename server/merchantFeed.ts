// Google Merchant Center product feed (RSS 2.0 + g: namespace).
// Generated live from products.json + Item Master stock, so Merchant Center only has to fetch it on a schedule.
//   Feed:   /feeds/google-merchant.xml
//   Images: /feeds/google-img/<ID>.jpg  (white-background square JPG generated from the product photo)
import type { Express } from "express";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { storage } from "./storage";
import { getStockMap } from "./googleSheets";
import { BASE_URL } from "./seo";

const WINE_TYPES = new Set(["Red", "White", "Rose", "Sparkling", "Sparkling Red", "Champagne", "Fortified"]);
const SPIRIT_TYPES = new Set(["Whisky", "Gin"]);
const EXCLUDED_TYPES = new Set(["Supplement"]); // health-related products need separate policy review

const ALC = "Food, Beverages & Tobacco > Beverages > Alcoholic Beverages";
function googleCategory(type: string): string {
  if (WINE_TYPES.has(type)) return `${ALC} > Wine`;
  if (SPIRIT_TYPES.has(type)) return `${ALC} > Liquor & Spirits`;
  return ALC;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n: number) => `${n.toFixed(2)} HKD`;
const tag = (name: string, v: unknown) => (v === undefined || v === null || v === "" ? "" : `      <g:${name}>${esc(v)}</g:${name}>\n`);

function cleanName(p: any) {
  return String(p.name).includes(" - ") ? String(p.name).split(" - ").slice(1).join(" - ") : String(p.name);
}
function fullName(p: any) {
  let n = cleanName(p).trim();
  const b = String(p.brand || "").trim();
  if (b && !n.toLowerCase().startsWith(b.toLowerCase())) n = `${b} ${n}`;
  if (p.vintage && !n.includes(String(p.vintage))) n = `${n} ${p.vintage}`;
  return n;
}
function description(p: any): string {
  const parts: string[] = [];
  parts.push(`${fullName(p)} from ${[p.region, p.country].filter(Boolean).join(", ")}.`);
  if (p.grape) parts.push(`Grape: ${p.grape}.`);
  if (p.size) parts.push(`Size: ${p.size}.`);
  const note = p.tasting_note || (Array.isArray(p.tasting_notes) ? "" : "");
  if (note) parts.push(String(note).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  if (Array.isArray(p.ratings) && p.ratings.length) {
    parts.push(p.ratings.slice(0, 3).map((r: any) => `${r.source} ${r.score}`).join(", ") + ".");
  }
  parts.push("Imported and sold by Terroir & Craft 天地人酒業, Hong Kong. For adults of legal drinking age only.");
  return parts.join(" ").slice(0, 4900);
}

function imagePathOf(p: any): string {
  return String(p.image_url || p.image || "").split("?")[0];
}

export function registerMerchantFeed(app: Express) {
  app.get("/feeds/google-merchant.xml", async (_req, res) => {
    try {
      const stock = await getStockMap();
      if ((!stock || Object.keys(stock).length === 0) && process.env.FEED_ALLOW_EMPTY_STOCK !== "1") {
        // never publish a feed with guessed availability; Merchant Center keeps the previous data
        return res.status(503).type("text/plain").send("Stock data unavailable, try again shortly");
      }
      const products: any[] = await storage.getAllProducts();
      let items = "";
      let count = 0;
      for (const p of products) {
        if (EXCLUDED_TYPES.has(p.type)) continue;
        const img = imagePathOf(p);
        const price = Number(p.price);
        if (!img || !isFinite(price) || price <= 0) continue;
        const promo = Number(p.promo_price);
        const qty = stock ? stock[p.id] : undefined;
        const available = qty === undefined || qty > 0;
        const promos: string[] = Array.isArray(p.promotions) ? p.promotions : p.promotion ? [p.promotion] : [];
        items +=
          `    <item>\n` +
          tag("id", p.id) +
          tag("title", fullName(p).slice(0, 150)) +
          tag("description", description(p)) +
          tag("link", `${BASE_URL}/wines/${encodeURIComponent(p.id)}`) +
          tag("image_link", `${BASE_URL}/feeds/google-img/${encodeURIComponent(p.id)}.jpg`) +
          tag("availability", available ? "in_stock" : "out_of_stock") +
          tag("price", money(price)) +
          (promo > 0 && promo < price ? tag("sale_price", money(promo)) : "") +
          tag("condition", "new") +
          tag("brand", p.brand) +
          tag("identifier_exists", "no") +
          tag("google_product_category", googleCategory(p.type)) +
          tag("product_type", [p.type, p.country, p.region].filter(Boolean).join(" > ")) +
          tag("age_group", "adult") +
          tag("custom_label_0", p.exclusive ? "TC Exclusive" : "Imported") +
          tag("custom_label_1", promos.join(",")) +
          tag("custom_label_2", p.type) +
          `    </item>\n`;
        count++;
      }
      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n` +
        `    <title>Terroir &amp; Craft 天地人酒業</title>\n    <link>${BASE_URL}</link>\n` +
        `    <description>Terroir &amp; Craft product feed (${count} items)</description>\n${items}  </channel>\n</rss>\n`;
      res.set("Cache-Control", "no-cache").type("application/xml").send(xml);
    } catch (e) {
      console.error("[MerchantFeed] failed", e);
      res.status(500).type("text/plain").send("Feed generation failed");
    }
  });

  // White-background square JPG (transparent PNG bottle shots are not suitable for Merchant Center)
  const imgCache = new Map<string, Buffer>();
  app.get("/feeds/google-img/:file", async (req, res) => {
    try {
      const id = String(req.params.file).replace(/\.jpe?g$/i, "");
      const products: any[] = await storage.getAllProducts();
      const p = products.find((x) => x.id === id);
      if (!p) return res.status(404).end();
      const rel = imagePathOf(p);
      if (!rel || rel.includes("..")) return res.status(404).end();
      const roots = [path.resolve(__dirname, "public"), path.resolve(process.cwd(), "client/public")];
      const file = roots.map((r) => path.join(r, rel)).find((f) => fs.existsSync(f));
      if (!file) return res.status(404).end();
      const key = `${id}:${fs.statSync(file).mtimeMs}`;
      let buf = imgCache.get(key);
      if (!buf) {
        const trimmed = await sharp(file).trim({ threshold: 10 }).toBuffer().catch(() => fs.readFileSync(file));
        const fitted = await sharp(trimmed).resize(1100, 1100, { fit: "inside" }).toBuffer();
        const meta = await sharp(fitted).metadata();
        const w = meta.width || 1100, h = meta.height || 1100;
        const left = Math.floor((1200 - w) / 2), top = Math.floor((1200 - h) / 2);
        buf = await sharp(fitted)
          .flatten({ background: "#ffffff" })
          .extend({ top, bottom: 1200 - h - top, left, right: 1200 - w - left, background: "#ffffff" })
          .jpeg({ quality: 88 })
          .toBuffer();
        imgCache.set(key, buf);
      }
      res.set("Cache-Control", "public, max-age=86400").type("image/jpeg").send(buf as Buffer);
    } catch (e) {
      console.error("[MerchantFeed] image failed", e);
      res.status(500).end();
    }
  });
}
