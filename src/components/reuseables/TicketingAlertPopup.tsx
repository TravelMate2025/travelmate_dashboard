"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";
import type { AppNotification } from "@/hooks/api/notification";
import NotificationService from "@/services/notification";

/** Notifications that pop up, by the dashboard page they link to: flight
 *  ticketing alerts, customer chats, and support tickets. */
const QUEUE_LINK = "/Dashboard/flights-ticketing-queue";
const KINDS = [
  { match: (link: string) => link === QUEUE_LINK, label: "Flight ticketing", open: "Open Ticketing Queue" },
  { match: (link: string) => link.startsWith("/Dashboard/support/chats/"), label: "Customer chat", open: "Open chat" },
  { match: (link: string) => link.startsWith("/Dashboard/support/ticket/"), label: "Support ticket", open: "Open ticket" },
];
/** Fallback when the live connection drops: check for new alerts this often. */
const CHECK_EVERY_MS = 20_000;

type Alert = { id: string; title: string; message: string; link: string; kind: (typeof KINDS)[number] };

const asAlert = (n: AppNotification): Alert | null => {
  const details = (n.notification_details ?? {}) as { title?: string; message?: string; link?: string };
  const link = details.link ?? "";
  const kind = KINDS.find((k) => k.match(link));
  if (n.is_read || !kind) return null;
  return { id: String(n.id), title: details.title ?? "Needs attention", message: details.message ?? "", link, kind };
};

/** A short two-tone chime, made in the browser (no sound file). Browsers only
 *  play it after the admin has clicked somewhere on the page once. */
const chime = () => {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1175].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = hz;
      const start = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    // sound is a bonus; the pop-up still shows
  }
};

const canNotify = () => typeof window !== "undefined" && "Notification" in window;

type Props = {
  /** Live notifications from the dashboard's WebSocket. */
  liveMessages: AppNotification[];
  /** Called when the bell should reload: an alert the live connection missed, or alerts marked read. */
  onFound?: () => void;
};

/** Ticketing alerts as a pop-up that stays until an admin acts on it, with a
 *  chime and, when the dashboard tab isn't in view, a desktop notification.
 *  Fed by the live connection and, in case that drops, a check every minute. */
const TicketingAlertPopup = ({ liveMessages, onFound }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  // An admin already on that chat or ticket sees the message there: no pop-up
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  // Alerts that came in while the dashboard tab wasn't in view: the tab title flashes until it is
  const [missed, setMissed] = useState(0);
  const seen = useRef<Set<string>>(new Set());
  const onFoundRef = useRef(onFound);
  onFoundRef.current = onFound;

  // Back on the tab: stop flashing, and re-read the permission (it may have changed in site settings)
  useEffect(() => {
    const onVisible = () => {
      if (canNotify()) setPermission(Notification.permission);
      if (document.visibilityState === "visible") setMissed(0);
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Flash the tab title: works in a background tab with no permission needed
  useEffect(() => {
    if (!missed) return;
    const original = document.title;
    const flash = `(${missed}) Needs attention`;
    const timer = setInterval(() => {
      document.title = document.title === flash ? original : flash;
    }, 1000);
    document.title = flash;
    return () => {
      clearInterval(timer);
      document.title = original;
    };
  }, [missed]);

  const raise = useCallback((found: Alert[], { quiet = false } = {}) => {
    const unseen = found.filter((a) => !seen.current.has(a.id));
    unseen.forEach((a) => seen.current.add(a.id));
    const fresh = unseen.filter((a) => a.link === QUEUE_LINK || a.link.split("?")[0] !== pathRef.current);
    if (!fresh.length) return false;
    // One card per chat or ticket: a newer message replaces the older one
    setAlerts((prev) => [...fresh, ...prev.filter((p) => p.link === QUEUE_LINK || !fresh.some((f) => f.link === p.link))]);
    if (quiet) return true;
    if (document.visibilityState !== "visible") setMissed((n) => n + fresh.length);
    chime();
    if (canNotify() && Notification.permission === "granted" && document.visibilityState !== "visible") {
      fresh.forEach((a) => {
        const note = new Notification(a.title, { body: a.message, tag: `alert-${a.id}` });
        note.onclick = () => {
          window.focus();
          router.push(a.link);
          note.close();
        };
      });
    }
    return true;
  }, [router]);

  // Live: alerts pushed over the WebSocket
  useEffect(() => {
    const latest = liveMessages[liveMessages.length - 1];
    const alert = latest ? asAlert(latest) : null;
    if (alert) raise([alert]);
  }, [liveMessages, raise]);

  // Fallback: unread alerts from the API. The first check shows what's already
  // waiting (without a chime); later checks catch what the live connection missed.
  useEffect(() => {
    let first = true;
    let stopped = false;
    const check = async () => {
      try {
        // Only pop-up alerts (chats, tickets, ticketing), up to 100: enough to see them all
        const { data } = await instance.get(`${env.api.notification}?is_read=false&alerts=true&page_size=100`);
        const found = ((data?.results ?? []) as AppNotification[]).map(asAlert).filter((a): a is Alert => !!a);
        if (stopped) return;
        // Someone else took the chat or ticket (the server marked our alert read):
        // drop its card. Only when the whole unread list came back in one page.
        if (!data?.next) {
          const stillUnread = new Set(((data?.results ?? []) as AppNotification[]).map((n) => String(n.id)));
          let dropped = false;
          setAlerts((prev) => {
            const kept = prev.filter((a) => stillUnread.has(a.id));
            dropped = kept.length !== prev.length;
            return dropped ? kept : prev;
          });
          if (dropped) onFoundRef.current?.();
        }
        if (raise(found, { quiet: first }) && !first) onFoundRef.current?.();
      } catch {
        // try again at the next check
      } finally {
        first = false;
      }
    };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [raise]);

  if (!alerts.length) return null;

  const dismiss = (id: string) => setAlerts((prev) => prev.filter((a) => a.id !== id));
  const open = () => {
    // Open the newest; it and others for the same page count as seen
    const target = alerts[0];
    const ids = alerts.filter((a) => a.link === target.link).map((a) => a.id);
    setAlerts((prev) => prev.filter((a) => a.link !== target.link));
    router.push(target.link);
    // Opened = seen: mark them read so they don't pop up again after a reload
    NotificationService.markNotificationAsRead(ids).then(() => onFoundRef.current?.()).catch(() => undefined);
  };
  const askPermission = async () => {
    if (canNotify()) setPermission(await Notification.requestPermission());
  };
  const [latest, ...older] = alerts;

  return (
    <div role="alertdialog" aria-live="assertive" aria-labelledby="ticketing-alert-title"
      className="fixed bottom-6 right-6 z-[1000] w-[360px] max-w-[calc(100vw-32px)] rounded-[12px] border-l-4 border-[#F28C28] bg-white p-4 shadow-2xl">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-[#F28C28]">{latest.kind.label}</p>
      <h2 id="ticketing-alert-title" className="mt-1 text-[16px] font-semibold text-[#181818]">{latest.title}</h2>
      {latest.message && <p className="mt-1 text-[13px] text-[#4E4F52] line-clamp-4">{latest.message}</p>}
      {older.length > 0 && (
        <p className="mt-2 text-[13px] font-medium text-[#181818]">
          + {older.length} more waiting (Later shows the next)
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={open} className="rounded-[8px] bg-[#023E8A] px-4 py-2 text-[13px] font-medium text-white">
          {latest.kind.open}
        </button>
        <button type="button" onClick={() => dismiss(latest.id)} className="rounded-[8px] border px-4 py-2 text-[13px]">
          Later
        </button>
      </div>
      {permission === "default" && (
        <button type="button" onClick={askPermission} className="mt-3 text-[12px] text-[#023E8A] underline">
          Also alert me when the dashboard is in another tab
        </button>
      )}
      {permission === "denied" && (
        <p role="note" className="mt-3 rounded-[8px] bg-[#FFF4E5] p-2 text-[12px] text-[#181818]">
          Desktop alerts are blocked for this site, so you won&apos;t be told while the dashboard is in another tab
          (the tab title still flashes). To turn them on: click the icon to the left of the web address →
          Notifications → Allow, then reload the page.
        </p>
      )}
      <p className="mt-2 text-[11px] text-[#4E4F52]">
        Stays until you open it or press Later, or until another admin takes this chat or ticket. The bell keeps it too.
      </p>
    </div>
  );
};

export default TicketingAlertPopup;
