"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";
import type { AppNotification } from "@/hooks/api/notification";
import NotificationService from "@/services/notification";

/** Where the backend points ticketing alerts ("Send a PNR to a consolidator",
 *  "Don't send this PNR", "Cancel with the consolidator", deadline warnings). */
const QUEUE_LINK = "/Dashboard/flights-ticketing-queue";
/** Fallback when the live connection drops: check for new alerts this often. */
const CHECK_EVERY_MS = 60_000;

type Alert = { id: string; title: string; message: string };

const asAlert = (n: AppNotification): Alert | null => {
  const details = (n.notification_details ?? {}) as { title?: string; message?: string; link?: string };
  if (n.is_read || details.link !== QUEUE_LINK) return null;
  return { id: String(n.id), title: details.title ?? "Flight booking needs attention", message: details.message ?? "" };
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
    const flash = `(${missed}) Flight to send`;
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
    const fresh = found.filter((a) => !seen.current.has(a.id));
    if (!fresh.length) return false;
    fresh.forEach((a) => seen.current.add(a.id));
    setAlerts((prev) => [...fresh, ...prev]);
    if (quiet) return true;
    if (document.visibilityState !== "visible") setMissed((n) => n + fresh.length);
    chime();
    if (canNotify() && Notification.permission === "granted" && document.visibilityState !== "visible") {
      fresh.forEach((a) => {
        const note = new Notification(a.title, { body: a.message, tag: `ticketing-${a.id}` });
        note.onclick = () => {
          window.focus();
          router.push(QUEUE_LINK);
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
        const { data } = await instance.get(`${env.api.notification}?is_read=false&source_app=flights`);
        const found = ((data?.results ?? []) as AppNotification[]).map(asAlert).filter((a): a is Alert => !!a);
        if (!stopped && raise(found, { quiet: first }) && !first) onFoundRef.current?.();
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
    const ids = alerts.map((a) => a.id);
    setAlerts([]);
    router.push(QUEUE_LINK);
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
      <p className="text-[12px] font-semibold uppercase tracking-wide text-[#F28C28]">Flight ticketing</p>
      <h2 id="ticketing-alert-title" className="mt-1 text-[16px] font-semibold text-[#181818]">{latest.title}</h2>
      {latest.message && <p className="mt-1 text-[13px] text-[#4E4F52] line-clamp-4">{latest.message}</p>}
      {older.length > 0 && (
        <p className="mt-2 text-[13px] font-medium text-[#181818]">
          + {older.length} more waiting in the Ticketing Queue
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={open} className="rounded-[8px] bg-[#023E8A] px-4 py-2 text-[13px] font-medium text-white">
          Open Ticketing Queue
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
        Stays until you open the queue or press Later. The bell keeps it too.
      </p>
    </div>
  );
};

export default TicketingAlertPopup;
