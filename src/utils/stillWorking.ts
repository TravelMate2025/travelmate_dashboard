"use client";
import { useEffect } from "react";
import StaffActivityService from "@/services/staffActivity";

/** "Still working" for Staff Activity hours (staff_activity_plan.md): at most
 *  once a minute, and only when this tab is in front and the admin clicked,
 *  typed, scrolled or moved the mouse. Background checks (the booking alert
 *  poll, the chat connection) never send it, so an empty desk counts nothing. */
const EVENTS: Array<keyof WindowEventMap> = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"];
const EVERY_MS = 60_000;

export const useStillWorking = (enabled: boolean) => {
  useEffect(() => {
    if (!enabled) return;
    let last = 0;
    const onActivity = () => {
      const now = Date.now();
      if (document.visibilityState !== "visible" || now - last < EVERY_MS) return;
      last = now;
      StaffActivityService.ping().catch(() => {
        // not counted this minute; never bother the admin about it
      });
    };
    EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
  }, [enabled]);
};
