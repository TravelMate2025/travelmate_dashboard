"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteStaff, removeFromStaff } from "@/services/admin";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";

export type StaffPerson = { email: string; name?: string };

const errorText = (error: any, fallback: string) => error?.response?.data?.message || fallback;

/** Remove from staff: for someone who has left. Switched off, past work kept. */
export function RemoveFromStaffDialog({ person, onClose, onDone }: {
  person: StaffPerson | null;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!person) return;
    setBusy(true);
    try {
      const res = await removeFromStaff(person.email.trim());
      const back = res.data.chats_returned + res.data.tickets_returned;
      showSuccessToast({
        message: `${person.email} was removed from staff`,
        description: back ? `${res.data.chats_returned} open chat(s) and ${res.data.tickets_returned} ticket(s) went back to the queue.` : undefined,
      });
      onClose();
      await onDone();
    } catch (error: any) {
      showErrorToast({ message: errorText(error, "Couldn't remove them from staff. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(person)} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="w-full lg:max-w-lg max-w-sm p-6 space-y-3">
        <DialogHeader>
          <DialogTitle>Remove {person?.name || person?.email} from staff?</DialogTitle>
          <DialogDescription className="text-[14px] text-[#4E4F52] leading-relaxed break-all">{person?.email}</DialogDescription>
        </DialogHeader>
        <ul className="list-disc pl-5 text-[14px] text-[#181818] space-y-1">
          <li>They&apos;re signed out now and can&apos;t sign in again.</li>
          <li>They lose every role and disappear from staff lists, Staff Activity included (from next month; this month still shows the days they worked).</li>
          <li>Chats and tickets they have open go back to the queue for others.</li>
          <li>Their past chats, tickets and activity stay, under their name.</li>
          <li>To bring them back, invite them again with a role.</li>
        </ul>
        <div className="flex gap-3 justify-end pt-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button className="bg-[#D72638] hover:bg-red-800" onClick={confirm} disabled={busy}>
            {busy ? "Removing…" : "Remove from staff"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Delete: only for an account with nothing on record (the server checks again). */
export function DeleteStaffDialog({ person, onClose, onDone }: {
  person: StaffPerson | null;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!person) return;
    setBusy(true);
    try {
      await deleteStaff(person.email.trim());
      showSuccessToast({ message: `${person.email} was deleted` });
      onClose();
      await onDone();
    } catch (error: any) {
      showErrorToast({ message: errorText(error, "Couldn't delete this account. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(person)} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="w-full lg:max-w-lg max-w-sm p-6 space-y-3">
        <DialogHeader>
          <DialogTitle>Delete {person?.name || person?.email}?</DialogTitle>
          <DialogDescription className="text-[14px] text-[#4E4F52] leading-relaxed break-all">{person?.email}</DialogDescription>
        </DialogHeader>
        <ul className="list-disc pl-5 text-[14px] text-[#181818] space-y-1">
          <li>This account has no work on record: no chats, tickets, bookings or activity, and under 15 minutes on the dashboard.</li>
          <li>It&apos;s deleted for good, with its roles and any pending invitations. This can&apos;t be undone.</li>
          <li>Their sign-ins stay on Staff Activity under their email.</li>
          <li>You can invite the same email again later; they start as a new person.</li>
        </ul>
        <div className="flex gap-3 justify-end pt-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button className="bg-[#D72638] hover:bg-red-800" onClick={confirm} disabled={busy}>
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
