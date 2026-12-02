import { google } from "googleapis";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { getAuth } from "./googleSheets";

// Daily full snapshot of the members table -> Google Sheet.
// Writes to its OWN tab so the existing "工作表1" registration log is never touched.
const MEMBERS_SHEET_ID = "1knojavzlakQAQjPLMhhAwpPNsUhuSkhISVYEyIOpD_U";
const SYNC_TAB = "會員總表(自動同步)";
const SYNC_HOUR_HKT = 3; // 03:00 Hong Kong time every day

const HEADERS = [
  "會員編號", "姓名", "Email", "電話", "級別", "積分", "地址", "地區",
  "訂閱 Newsletter", "IG 獎勵", "Facebook 獎勵", "首張訂單獎勵",
  "訂單數", "累積消費 (HK$)", "最近下單", "註冊日期",
];

const hkt = (v: any) => {
  if (!v) return "";
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString("zh-HK", { timeZone: "Asia/Hong_Kong", hour12: false });
};
const yn = (b: any) => (b ? "是" : "");

let running = false;
export let lastMemberSync: { at: string; rows: number; error?: string } | null = null;

export async function syncMembersToSheet(): Promise<{ rows: number }> {
  if (running) throw new Error("Member sync already running");
  running = true;
  try {
    const result = await db.execute(sql`
      SELECT m.id, m.name, m.email, m.phone, m.tier, m.points, m.address, m.district,
             m.bonus_newsletter, m.bonus_ig, m.bonus_facebook, m.bonus_first_order, m.created_at,
             COALESCE(o.cnt, 0) AS order_count,
             COALESCE(o.total, 0) AS order_total,
             o.last_order
      FROM members m
      LEFT JOIN (
        SELECT member_id, COUNT(*) AS cnt, SUM(amount_paid) AS total, MAX(created_at) AS last_order
        FROM orders WHERE member_id IS NOT NULL GROUP BY member_id
      ) o ON o.member_id = m.id
      ORDER BY m.id ASC
    `);
    const rows: any[][] = (result.rows as any[]).map(r => [
      r.id, r.name, r.email, r.phone || "", r.tier, r.points, r.address || "", r.district || "",
      yn(r.bonus_newsletter), yn(r.bonus_ig), yn(r.bonus_facebook), yn(r.bonus_first_order),
      Number(r.order_count), Math.round(Number(r.order_total) * 100) / 100,
      hkt(r.last_order), hkt(r.created_at),
    ]);

    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    // Ensure the tab exists
    const meta = await sheets.spreadsheets.get({ spreadsheetId: MEMBERS_SHEET_ID, fields: "sheets.properties.title" });
    const exists = (meta.data.sheets || []).some(s => s.properties?.title === SYNC_TAB);
    if (!exists) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: MEMBERS_SHEET_ID,
        requestBody: { requests: [{ addSheet: { properties: { title: SYNC_TAB, gridProperties: { frozenRowCount: 1 } } } }] },
      });
    }
    const q = `'${SYNC_TAB}'`;
    await sheets.spreadsheets.values.clear({ spreadsheetId: MEMBERS_SHEET_ID, range: `${q}!A:Z` });
    const syncedAt = hkt(new Date());
    await sheets.spreadsheets.values.update({
      spreadsheetId: MEMBERS_SHEET_ID,
      range: `${q}!A1`,
      valueInputOption: "RAW", // keep phone numbers / text exactly as stored
      requestBody: {
        values: [
          [...HEADERS, "", "最後同步 (HKT)"],
          ...rows.map((r, i) => (i === 0 ? [...r, "", syncedAt] : r)),
        ],
      },
    });
    lastMemberSync = { at: syncedAt, rows: rows.length };
    console.log(`[MemberSync] ${rows.length} members written to Google Sheet`);
    return { rows: rows.length };
  } catch (err) {
    lastMemberSync = { at: hkt(new Date()), rows: 0, error: String(err) };
    console.error("[MemberSync] failed:", err);
    throw err;
  } finally {
    running = false;
  }
}

// Run every day at SYNC_HOUR_HKT (HKT = UTC+8, no DST), plus once shortly after boot.
export function startMemberSyncSchedule() {
  if (!process.env.DATABASE_URL || !process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    console.warn("[MemberSync] disabled (DATABASE_URL or GOOGLE_SERVICE_ACCOUNT_JSON missing)");
    return;
  }
  const msUntilNext = () => {
    const now = new Date();
    const hktNow = new Date(now.getTime() + 8 * 3600_000);
    const next = new Date(Date.UTC(hktNow.getUTCFullYear(), hktNow.getUTCMonth(), hktNow.getUTCDate(), SYNC_HOUR_HKT) - 8 * 3600_000);
    if (next.getTime() <= now.getTime()) next.setUTCDate(next.getUTCDate() + 1);
    return next.getTime() - now.getTime();
  };
  const loop = () => {
    setTimeout(async () => {
      try { await syncMembersToSheet(); } catch {}
      loop();
    }, msUntilNext());
  };
  loop();
  setTimeout(() => { syncMembersToSheet().catch(() => {}); }, 60_000);
}
