"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircleIcon } from "lucide-react";
import { fetchStaffWithoutRole, type StaffAccount } from "@/services/admin";
import { DeleteStaffDialog, RemoveFromStaffDialog, type StaffPerson } from "./StaffDialogs";

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null;

/** Admin Roles → Staff with no role: active staff accounts that belong to no role,
 *  so no role page lists them. Remove them from staff, or delete unused ones. */
export default function StaffWithoutRole() {
  const [people, setPeople] = useState<StaffAccount[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [toRemove, setToRemove] = useState<StaffPerson | null>(null);
  const [toDelete, setToDelete] = useState<StaffPerson | null>(null);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const res = await fetchStaffWithoutRole();
      setPeople(res.data.results ?? []);
    } catch {
      setFailed(true);
      setPeople([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="px-2 space-y-4">
      <p className="text-[13px] text-[#4E4F52] leading-relaxed">
        Staff accounts that can still sign in but belong to no role, so no role page lists them. Usually someone was taken off
        their last role. <strong>Remove from staff</strong> if they have left
        (they can&apos;t sign in, their past work stays), or <strong>Delete</strong> if the account was never used for work
        (only shown when there are no chats, tickets, bookings or activity on record).
      </p>

      {people === null ? (
        <div className="flex justify-center py-10"><LoaderCircleIcon className="animate-spin" /></div>
      ) : failed ? (
        <p className="text-center text-[#D72638] py-6">Couldn&apos;t load the list. Please refresh the page.</p>
      ) : people.length === 0 ? (
        <p className="text-center text-gray-500 py-6">Every staff account has a role.</p>
      ) : (
        <div className="divide-y border rounded-lg">
          {people.map((p) => (
            <div key={p.email} className="flex flex-wrap justify-between items-start gap-3 p-3">
              <div className="min-w-0">
                <p className="font-medium">{p.name || "No name"}</p>
                <p className="text-muted-foreground break-all">{p.email}</p>
                <p className="text-[12px] text-[#4E4F52] mt-1">
                  Joined {day(p.date_joined) ?? "-"} · {p.last_login ? `last signed in ${day(p.last_login)}` : "never signed in"}
                </p>
                <p className="text-[12px] text-[#4E4F52]">
                  {p.can_delete ? "No work on record." : `On record: ${p.work.join(", ")}.`}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setToRemove(p)}
                  className="text-[13px] font-semibold text-[#D72638] hover:underline whitespace-nowrap"
                >
                  Remove from staff
                </button>
                {p.can_delete && (
                  <button
                    type="button"
                    onClick={() => setToDelete(p)}
                    className="text-[13px] font-semibold text-[#D72638] hover:underline whitespace-nowrap"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <RemoveFromStaffDialog person={toRemove} onClose={() => setToRemove(null)} onDone={load} />
      <DeleteStaffDialog person={toDelete} onClose={() => setToDelete(null)} onDone={load} />
    </div>
  );
}
