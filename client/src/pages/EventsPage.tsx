import { Link } from "wouter";
import { CalendarDays, MapPin, Camera } from "lucide-react";
import { API_BASE } from "@/lib/queryClient";
import { EVENTS, type EventItem } from "@shared/events";

const WINE = "hsl(355,62%,28%)";

function EventCard({ ev, past }: { ev: EventItem; past: boolean }) {
  return (
    <Link href={`/events/${ev.id}`}>
      <a className="group block bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg transition-shadow" data-testid={`card-event-${ev.id}`}>
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          <img
            src={`${API_BASE}${ev.thumb || ev.image}`}
            alt={ev.titleEn}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${past ? "grayscale-[60%]" : ""}`}
          />
          <span
            className="absolute top-3 left-3 font-body text-[11px] tracking-[0.15em] uppercase px-3 py-1 rounded-full text-white"
            style={{ background: past ? "rgba(30,30,30,.8)" : WINE }}
          >
            {past ? "Past Event" : "Upcoming"}
          </span>
          {past && ev.gallery && ev.gallery.length > 0 && (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 font-body text-[11px] px-2.5 py-1 rounded-full bg-black/70 text-white">
              <Camera className="h-3 w-3" /> {ev.gallery.length}
            </span>
          )}
        </div>
        <div className="p-5">
          <h3 className="font-display text-xl font-light leading-snug mb-1">{ev.title}</h3>
          <p className="font-body text-xs text-muted-foreground mb-4">{ev.titleEn}</p>
          <div className="space-y-1.5 font-body text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" style={{ color: WINE }} />{ev.dateLabel} · {ev.timeLabel}</div>
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" style={{ color: WINE }} />{ev.venue}</div>
          </div>
          <div className="flex items-center justify-between mt-5 pt-4 border-t border-border">
            <span className="font-display text-lg" style={{ color: WINE }}>{ev.price}<span className="font-body text-[11px] text-muted-foreground ml-1">每位</span></span>
            <span className="font-body text-sm underline-offset-4 group-hover:underline" style={{ color: WINE }}>
              {past ? "查看相片 →" : "了解詳情及報名 →"}
            </span>
          </div>
        </div>
      </a>
    </Link>
  );
}

export default function EventsPage() {
  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const upcoming = EVENTS.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = EVENTS.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="bg-background min-h-screen">
      <div className="py-14 sm:py-20 px-4 sm:px-6 text-white" style={{ background: "linear-gradient(135deg, hsl(20,12%,10%) 0%, hsl(355,50%,18%) 100%)" }}>
        <div className="max-w-5xl mx-auto">
          <p className="font-body text-xs tracking-[0.2em] uppercase text-white/60 mb-3">Events 活動</p>
          <h1 className="font-display text-3xl sm:text-5xl font-light mb-3">品酒晚宴及活動</h1>
          <p className="font-body text-sm text-white/70 max-w-xl leading-relaxed">與酒莊莊主、名廚及愛酒同好同場品酒。立即報名，預留你的座位。</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-14">
        <section>
          <div className="flex items-baseline gap-3 mb-6">
            <h2 className="font-display text-2xl font-light">即將舉行 Upcoming</h2>
            <span className="font-body text-xs text-muted-foreground">{upcoming.length} 項活動</span>
          </div>
          {upcoming.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl py-12 text-center font-body text-sm text-muted-foreground">暫時未有新活動，請留意我們的最新消息。</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcoming.map((ev) => <EventCard key={ev.id} ev={ev} past={false} />)}
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section>
            <div className="flex items-baseline gap-3 mb-6">
              <h2 className="font-display text-2xl font-light">活動回顧 Past Events</h2>
              <span className="font-body text-xs text-muted-foreground">{past.length} 項活動</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {past.map((ev) => <EventCard key={ev.id} ev={ev} past={true} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
