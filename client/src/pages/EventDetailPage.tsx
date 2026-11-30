import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Camera, CalendarDays, Clock, MapPin, Phone, MessageCircle, UtensilsCrossed, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, API_BASE } from "@/lib/queryClient";
import { EVENTS, type EventItem } from "@shared/events";

const WINE = "hsl(355,62%,28%)";

function RegisterForm({ ev }: { ev: EventItem }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", phone: "", email: "", seats: "2", notes: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim()) {
      toast({ title: "請填寫姓名、電話及電郵", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      await apiRequest("POST", "/api/events/register", { eventId: ev.id, ...form, seats: Number(form.seats) });
      setDone(true);
    } catch {
      toast({ title: "提交失敗，請稍後再試或致電查詢", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="text-center py-8" data-testid="event-register-done">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full flex items-center justify-center text-white" style={{ background: WINE }}>
          <Check className="h-6 w-6" />
        </div>
        <h3 className="font-display text-2xl mb-2">報名已收到</h3>
        <p className="font-body text-sm text-muted-foreground leading-relaxed">
          我們已發送確認電郵至 {form.email}。同事會盡快與你聯絡確認座位。<br />
          如有查詢，歡迎致電 {ev.phone} 或 WhatsApp。
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" data-testid="event-register-form">
      <div>
        <label className="font-body text-xs tracking-wide text-muted-foreground">姓名 Name *</label>
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} className="mt-1" data-testid="input-event-name" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="font-body text-xs tracking-wide text-muted-foreground">電話 Phone *</label>
          <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} className="mt-1" data-testid="input-event-phone" />
        </div>
        <div>
          <label className="font-body text-xs tracking-wide text-muted-foreground">電郵 Email *</label>
          <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="mt-1" data-testid="input-event-email" />
        </div>
      </div>
      <div>
        <label className="font-body text-xs tracking-wide text-muted-foreground">人數 Number of guests</label>
        <select
          value={form.seats}
          onChange={(e) => set("seats", e.target.value)}
          className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 font-body text-sm"
          data-testid="select-event-seats"
        >
          {Array.from({ length: ev.maxSeats }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>{n} 位</option>
          ))}
        </select>
      </div>
      <div>
        <label className="font-body text-xs tracking-wide text-muted-foreground">備註 Remarks（飲食禁忌、同枱要求等）</label>
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1" data-testid="input-event-notes" />
      </div>
      <Button type="submit" disabled={busy} className="w-full h-11 text-white" style={{ background: WINE }} data-testid="button-event-submit">
        {busy ? "提交中…" : "提交報名 Register"}
      </Button>
      <p className="font-body text-[11px] text-muted-foreground text-center leading-relaxed">
        提交後同事會與你確認座位。名額有限，先到先得。
      </p>
    </form>
  );
}

function EventSection({ ev, past }: { ev: EventItem; past: boolean }) {
  const facts = [
    { icon: CalendarDays, label: "日期", value: ev.dateLabel },
    { icon: Clock, label: "時間", value: ev.timeLabel },
    { icon: MapPin, label: "地點", value: `${ev.venue}\n${ev.address}` },
  ];
  return (
    <section id={ev.id} className="scroll-mt-24">
      <div className="relative overflow-hidden" style={{ background: "#1a1412" }}>
        <img
          src={`${API_BASE}${ev.image}`}
          alt={ev.titleEn}
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,14,12,.35) 0%, rgba(20,14,12,.88) 100%)" }} />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-white">
          <Link href="/events">
            <a className="inline-flex items-center gap-1 font-body text-xs text-white/70 hover:text-white mb-6" data-testid="link-back-events">
              <ArrowLeft className="h-3.5 w-3.5" /> 所有活動 All Events
            </a>
          </Link>
          <p className="font-body text-xs tracking-[0.22em] uppercase text-white/70 mb-4">
            {past ? "Past Event 活動回顧" : "Event 活動"} · {ev.tagline}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-light leading-tight mb-3">{ev.title}</h1>
          <p className="font-body text-sm sm:text-base text-white/70 mb-8">{ev.titleEn}</p>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <div className="font-display text-4xl sm:text-5xl text-[hsl(40,60%,70%)]">{ev.price}</div>
              <div className="font-body text-xs text-white/60 mt-1">{ev.priceNote}</div>
            </div>
            {past ? (
              <span className="font-body text-xs tracking-[0.18em] uppercase border border-white/40 rounded-full px-4 py-2 text-white/80">活動已完結 Ended</span>
            ) : (
              <a href="#register">
                <Button className="h-11 px-8 text-white" style={{ background: "hsl(355,62%,34%)" }} data-testid="button-event-register-top">
                  立即報名 Register
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-3 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-card border border-border rounded-xl p-4">
                <f.icon className="h-5 w-5 mb-2" style={{ color: WINE }} />
                <div className="font-body text-[11px] tracking-[0.15em] uppercase text-muted-foreground mb-1">{f.label}</div>
                <div className="font-body text-sm whitespace-pre-line leading-snug">{f.value}</div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {ev.summary.map((p, i) => (
              <p key={i} className="font-body text-sm text-muted-foreground leading-relaxed">{p}</p>
            ))}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4">
              <UtensilsCrossed className="h-5 w-5" style={{ color: WINE }} />
              <h2 className="font-display text-2xl font-light">{ev.menuTitle}配 6 款葡萄酒</h2>
            </div>
            <ul className="divide-y divide-border border border-border rounded-xl bg-card">
              {ev.menu.map((m, i) => (
                <li key={i} className="px-4 py-3 font-body text-sm">{m}</li>
              ))}
            </ul>
            {ev.menuUrl && (
              <a href={ev.menuUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-4 font-body text-sm underline" style={{ color: WINE }}>
                查閱菜單 View menu →
              </a>
            )}
          </div>

          {past && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Camera className="h-5 w-5" style={{ color: WINE }} />
                <h2 className="font-display text-2xl font-light">活動相片 Event Photos</h2>
              </div>
              {ev.recap && <p className="font-body text-sm text-muted-foreground leading-relaxed mb-4">{ev.recap}</p>}
              {ev.gallery && ev.gallery.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" data-testid="event-gallery">
                  {ev.gallery.map((src, i) => (
                    <a key={src} href={`${API_BASE}${src}`} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg bg-muted aspect-[4/3]">
                      <img src={`${API_BASE}${src}`} alt={`${ev.titleEn} photo ${i + 1}`} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="border border-dashed border-border rounded-xl py-10 text-center font-body text-sm text-muted-foreground">活動相片稍後上載</div>
              )}
            </div>
          )}

          <div>
            <h2 className="font-display text-2xl font-light mb-3">{ev.guestTitle}</h2>
            <p className="font-body text-sm text-muted-foreground leading-relaxed">{ev.guestBody}</p>
          </div>
        </div>

        <aside id="register" className="lg:col-span-2 scroll-mt-24">
          {past ? (
            <div className="lg:sticky lg:top-24 bg-card border border-border rounded-2xl p-6 text-center">
              <p className="font-body text-xs tracking-[0.2em] uppercase mb-2" style={{ color: WINE }}>Event Ended</p>
              <h2 className="font-display text-2xl font-light mb-2">活動已完結</h2>
              <p className="font-body text-sm text-muted-foreground leading-relaxed mb-5">多謝各位賓客參與。留意我們的最新活動，歡迎隨時查詢。</p>
              <Link href="/events"><a><Button variant="outline" className="w-full" data-testid="button-view-upcoming">查看最新活動</Button></a></Link>
            </div>
          ) : (
          <div className="lg:sticky lg:top-24 bg-card border border-border rounded-2xl p-6">
            <p className="font-body text-xs tracking-[0.2em] uppercase mb-2" style={{ color: WINE }}>Register 報名</p>
            <h2 className="font-display text-2xl font-light mb-1">預留座位</h2>
            <p className="font-body text-xs text-muted-foreground mb-5">名額有限，敬請即時訂座</p>
            <RegisterForm ev={ev} />
            <div className="mt-6 pt-5 border-t border-border space-y-2">
              <p className="font-body text-xs text-muted-foreground">或直接聯絡大公館</p>
              <a href={`tel:+852${ev.phone.replace("-", "")}`} className="flex items-center gap-2 font-body text-sm hover:underline">
                <Phone className="h-4 w-4" style={{ color: WINE }} /> (852) {ev.phone}
              </a>
              <a href={`https://wa.me/${ev.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-body text-sm hover:underline">
                <MessageCircle className="h-4 w-4" style={{ color: WINE }} /> WhatsApp 5308-7975
              </a>
            </div>
          </div>
          )}
        </aside>
      </div>
    </section>
  );
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ev = EVENTS.find((e) => e.id === id);
  if (!ev) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center bg-background">
        <h1 className="font-display text-3xl font-light mb-4">找不到此活動</h1>
        <Link href="/events"><a><Button variant="outline">返回活動列表</Button></a></Link>
      </div>
    );
  }
  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  return (
    <div className="bg-background min-h-screen">
      <EventSection ev={ev} past={ev.date < today} />
    </div>
  );
}
