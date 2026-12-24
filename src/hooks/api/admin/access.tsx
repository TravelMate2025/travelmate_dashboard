"use client";
import { useEffect, useState } from "react";
import env from "@/config/env";
import instance from "@/hooks/initializers/useAxiosDefaults";
import { useAuthContext } from "@/context/AuthContext";

/** What this admin may do (GET /api/admin/me/access/, from the permission
 *  groups on their roles). The dashboard hides the rest; the API checks again. */
export type Access = {
  is_superuser: boolean;
  permission_groups: string[];
  can: {
    flights_operations: boolean;
    flights_refunds: boolean;
    flights_settings: boolean;
    pricing: boolean;
    bookings: boolean;
    chat: boolean;
    tickets: boolean;
    faq: boolean;
    content: boolean;
    training: boolean;
    reports: boolean;
    users: boolean;
    admin_roles: boolean;
  };
};
export type Capability = keyof Access["can"];

// One request per signed-in session (keyed by its token)
let cached: Promise<Access | null> | null = null;
let cachedFor = "";

const load = (token: string) => {
  if (cachedFor !== token) {
    cached = null;
    cachedFor = token;
  }
  cached ??= instance
    .get<Access>(env.api.myAccess)
    .then((r) => r.data)
    .catch(() => {
      cached = null; // try again next time
      return null;
    });
  return cached;
};

/** null while loading (or when it couldn't be loaded). */
export const useMyAccess = (): Access | null => {
  const token = useAuthContext()?.accessToken || "";
  const [access, setAccess] = useState<Access | null>(null);
  useEffect(() => {
    if (!token) return;
    let live = true;
    load(token).then((a) => live && setAccess(a));
    return () => {
      live = false;
    };
  }, [token]);
  return access;
};

/** What each permission group unlocks: shown next to its checkbox when
 *  creating or editing a role. */
export const PERMISSION_GROUP_HELP: Record<string, string> = {
  "flights-operations":
    "Ticketing Queue: send paid flights to a consolidator, enter tickets, release PNRs. Gets the new-booking pop-up. Refunds also need Finance.",
  finance:
    "Pricing (our markup on flights, hotels and transfers) and service commissions: only Finance can change prices. With Flights Operations in the same role: confirm flight refunds.",
  "content-management": "CMS (policies, about us, partners), Flights Home (campaigns, popular routes) and QR codes (make, download, track scans). Not prices: those are Finance's.",
  "booking-management": "Bookings: see and change all hotel, transfer and flight bookings. (Flights Operations and Finance can see them, not change them.)",
  "user-management": "Users: see customer accounts and deactivate or reactivate them. Exporting and deleting customers stay with super admins.",
  "flights-settings": "Flights Ticketing: change the ticketing settings (handoff, time to pay, deadlines, which flights we sell) and the consolidator list. Give it only to a senior role.",
  "chat-messaging": "Customer Support → Chat: answer customers in live chat.",
  "support-tickets": "Customer Support → Tickets: the whole ticket queue, and chat. Other roles only see tickets escalated to them.",
  "faq-management": "Customer Support → FAQ: add and edit FAQs.",
  training: "Training: classes, sessions, registrants and tutors.",
  reports: "Report & Analytics, the dashboard figures and Export all data (includes customer details).",
  "system-audit": "Not used yet in the dashboard.",
  others: "Everything not in another group. Rarely needed.",
};
