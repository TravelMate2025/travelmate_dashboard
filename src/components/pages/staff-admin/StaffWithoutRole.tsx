"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircleIcon } from "lucide-react";
import { fetchStaffWithoutRole, type StaffAccount } from "@/services/admin";
import { DeleteStaffDialog, RemoveFromStaffDialog, type StaffPerson } from "./StaffDialogs";

const day = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null;

const linkButton = "text-[13px] font-semibold text-[#D72638] hover:underline whitespace-nowrap";

function PersonRow({ person, onRemove, onDelete }: {
  person: StaffAccount;
  onRemove?: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap justify-between items-start gap-3 p-3">
      <div className="min-w-0">
        <p className="font-medium">{person.name || "No name"}</p>
        <p className="text-muted-foreground break-all">{person.email}</p>
        <p className="text-[12px] text-[#4E4F52] mt-1">
          Joined {day(person.date_joined) ?? "-"} ·{" "}
          {person.removed_at
            ? `removed from staff ${day(person.removed_at)}`
            : person.last_login ? `last signed in ${day(person.last_login)}` : "never signed in"}
        </p>
        <p className="text-[12px] text-[#4E4F52]">
          {person.can_delete ? "No work on record." : `On record: ${person.work.join(", ")}.`}
        </p>
      </div>
      <div className="flex items-center gap-4">
        {onRemove && (
          <button type="button" onClick={onRemove} className={linkButton}>
            Remove from staff
          </button>
        )}
        {person.can_delete && (
          <button type="button" onClick={onDelete} className={linkButton}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

/** Admin Roles → Staff with no role: active staff accounts that belong to no role
 *  (so no role page lists them), and people already removed from staff. Remove
 *  the first from staff; delete either when the account was never used for work. */
export default function StaffWithoutRole() {
  const [people, setPeople] = useState<StaffAccount[] | null>(null);
  const [removed, setRemoved] = useState<StaffAccount[]>([]);
  const [failed, setFailed] = useState(false);
  const [toRemove, setToRemove] = useState<StaffPerson | null>(null);
  const [toDelete, setToDelete] = useState<StaffPerson | null>(null);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const res = await fetchStaffWithoutRole();
      setPeople(res.data.results ?? []);
      setRemoved(res.data.removed ?? []);
    } catch {
      setFailed(true);
      setPeople([]);
      setRemoved([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="px-2 space-y-4">
      <p className="text-[13px] text-[#4E4F52] leading-relaxed">
        Staff accounts that can still sign in but belong to no role, so no role page lists them. Usually someone was taken off
        their last role. <strong>Remove from staff</strong> if they have left (they can&apos;t sign in, their past work stays),
        or <strong>Delete</strong> if the account was never used for work (only shown when there are no chats, tickets,
        bookings or activity on record).
      </p>

      {people === null ? (
        <div className="flex justify-center py-10"><LoaderCircleIcon className="animate-spin" /></div>
      ) : failed ? (
        <p className="text-center text-[#D72638] py-6">Couldn&apos;t load the list. Please refresh the page.</p>
      ) : (
        <>
          {people.length === 0 ? (
            <p className="text-center text-gray-500 py-6">Every staff account that can sign in has a role.</p>
          ) : (
            <div className="divide-y border rounded-lg">
              {people.map((p) => (
                <PersonRow key={p.email} person={p} onRemove={() => setToRemove(p)} onDelete={() => setToDelete(p)} />
              ))}
            </div>
          )}

          <div className="pt-4 space-y-2">
            <h3 className="font-semibold">Removed from staff</h3>
            <p className="text-[13px] text-[#4E4F52] leading-relaxed">
              People you removed from staff. They can&apos;t sign in and aren&apos;t in the customer list. Their past work stays
              under their name; invite them again to bring them back. <strong>Delete</strong> shows only for someone who never
              did any work.
            </p>
            {removed.length === 0 ? (
              <p className="text-center text-gray-500 py-4">Nobody has been removed from staff.</p>
            ) : (
              <div className="divide-y border rounded-lg">
                {removed.map((p) => (
                  <PersonRow key={p.email} person={p} onDelete={() => setToDelete(p)} />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <RemoveFromStaffDialog person={toRemove} onClose={() => setToRemove(null)} onDone={load} />
      <DeleteStaffDialog person={toDelete} onClose={() => setToDelete(null)} onDone={load} />
    </div>
  );
}
