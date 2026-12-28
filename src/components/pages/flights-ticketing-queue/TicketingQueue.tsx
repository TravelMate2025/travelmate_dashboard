"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TicketingQueueService, QueuePage, QueueRow, ConsolidatorQueueItem } from "@/services/flightsTicketing";
import { ticketingErrorMessage } from "./errorMessage";
import { useMyAccess } from "@/hooks/api/admin/access";
import { showErrorToast, showSuccessToast } from "@/utils/toasters";
import MarkTicketedDialog from "./MarkTicketedDialog";
import ConfirmCancellationDialog from "./ConfirmCancellationDialog";
import MarkSentDialog, { copyText } from "./MarkSentDialog";
import ReleasePnrDialog from "./ReleasePnrDialog";
import RefundDialog from "./RefundDialog";
import { RecordCostDialog } from "@/features/flight-earnings";
import { RecordOutsideRefundDialog } from "@/features/outside-refund";

const th = "px-3 py-3 text-left text-[12px] lg:text-[13px] font-[500] text-[#181818]";
const td = "px-3 py-3 text-[12px] lg:text-[13px] text-[#181818] align-top";
const FILTERS = [
  ["PAID,TICKETING", "Waiting for tickets", "Every paid booking that doesn't have all its e-tickets yet. The ones the airline will cancel soonest are at the top."],
  ["COST_TO_RECORD", "Cost to record", "Ticketed bookings without the consolidator's cost: usually tickets the system picked up from Amadeus by itself, so nobody entered it. Use Record cost with the amount the consolidator told you. Until then the booking isn't in \"What we earned\". Oldest ticket first."],
  ["NOT_TICKETED", "Not ticketed in time", "Paid bookings nobody ticketed before the deadline, so Amadeus cancelled the PNR and the airline released the seats. The customer has been told we'll contact them. Either ask a consolidator to rebook the same trip (Copy details) and then use Enter tickets with the new ticket numbers and reference, or use Refund."],
  ["REFUND_FAILED", "Refunds to send again", "Refunds Flutterwave refused, usually \"Insufficient Wallet Balance\": our Flutterwave balance in that currency was too low. The customer has been told the refund is delayed. Top up the balance (or turn off automatic payout), then use Send refund again. For a booking not ticketed in time you can also change the amount there."],
  ["TO_SEND", "To send", "Paid bookings a staff member still has to send to a consolidator (\"Staff send the PNR by hand\"). Press Send, pass the details to one of the consolidators, then mark it sent. Send these first: the ones the airline will cancel soonest are at the top."],
  ["WITH_CONSOLIDATOR", "With the consolidator", "Sent to a consolidator and waiting for them to issue the tickets. We check Amadeus for the tickets automatically; when they send ticket numbers another way, use Enter tickets."],
  ["PAID", "Paid, not handed over", "Should stay empty. Paid, but the system couldn't pass the booking on (the reason is shown in red), usually because of Flight ticketing settings. Fix it there, then use Hand over."],
  ["TICKETED", "Ticketed", "Every traveller has an e-ticket. Shows whether the void window is still open (the ticket was issued today): a cancellation now can be voided for a full refund."],
  ["CANCELLATION_REQUESTED", "Cancellations", "Ticketed bookings the customer asked to cancel. Ask the consolidator to void the ticket (same day) or refund it, then use Confirm cancellation with the amount they confirm. No money goes back until you do."],
] as const;

const ACTIONS = [
  ["Check now", "Asks Flutterwave about the payment and Amadeus about the tickets and any airline schedule change straight away. This also happens automatically."],
  ["Hand over", "Sends the booking to the consolidator again, using Flight ticketing settings. Use it after fixing a failed handover."],
  ["Enter tickets", "Type in the 13-digit ticket numbers when the consolidator sends them by email or their portal instead of through Amadeus. The customer is told they're ticketed. For a booking not ticketed in time that a consolidator rebooked, also enter their new booking reference."],
  ["Confirm cancellation", "Use it once the consolidator has voided or refunded the ticket. The amount you enter, less the Flutterwave fee (customers bear it), goes back to the customer through Flutterwave, and the booking is closed."],
  ["Send", "Manual handoff: shows the booking's details (PNR, flights, travellers as on the passport, fare) to copy into your email or message to a consolidator, then records who you sent it to. Send again to switch to the other consolidator."],
  ["Copy details", "Copies those details straight away, without opening Send."],
  ["Refund", "Only for bookings not ticketed in time: choose the full amount (the default: it was our failure, so we keep no Flutterwave fee) or the amount less the Flutterwave fee with a reason. Closes the booking and emails the customer. Needs Flights Operations and Finance."],
  ["Send refund again", "For a refund Flutterwave refused: sends it again once the balance is topped up. For a booking not ticketed in time you can switch between the full amount and the amount less the fee. Never also refund from the Flutterwave dashboard."],
  ["Record cost", "In Cost to record: choose the consolidator that issued the ticket and enter exactly what we paid them. The dashboard then shows what we really kept on the booking."],
  ["Refunded outside TravelMate", "When you paid the customer back yourself (bank transfer, cash) instead of through Flutterwave: records the amount, day and how, closes the booking as refunded and can email a refund receipt. No money is sent. Only for bookings not ticketed in time, or whose Flutterwave refund was refused. Needs Flights Operations and Finance."],
  ["Release our PNR", "Only after a consolidator on another system has ticketed in theirs: cancels our own Amadeus booking so the airline doesn't hold the same people twice. The customer isn't refunded or told."],
] as const;
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
const age = (iso: string | null) => {
  if (!iso) return "";
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return minutes < 60 ? `${minutes} min` : minutes < 2880 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes / 1440)} days`;
};
const stateLabel = (r: QueueRow) =>
  r.state === "PAID" ? (r.handoff_error ? "Paid · handover failed" : "Paid · handing over")
  : r.state === "TICKETING" && r.to_send ? "To send to a consolidator"
  : r.state === "TICKETING" ? (r.ticketing_status === "partially_ticketed" ? "Partly ticketed" : r.sent ? `With ${r.sent.consolidator}` : "With the consolidator")
  : r.refund?.status === "failed" ? "Refund refused by Flutterwave · send again"
  : r.state === "NOT_TICKETED" ? "Not ticketed in time · rebook or refund"
  : r.state === "TICKETED" ? "Ticketed"
  : r.state === "CANCELLATION_REQUESTED" ? (r.cancellation?.kind === "VOID" ? "Cancel · void the ticket" : "Cancel · airline refund")
  : r.state;

/** Paid flight bookings waiting for tickets (flights_plan.md F6): deadline first, with the actions staff need. */
const TicketingQueue = () => {
  const [filter, setFilter] = useState<string>(FILTERS[0][0]);
  // Alerts link straight to a tab (e.g. ?tab=COST_TO_RECORD); only known tabs are accepted
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted && FILTERS.some(([value]) => value === wanted)) setFilter(wanted);
  }, []);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<QueuePage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [marking, setMarking] = useState<QueueRow | null>(null);
  const [confirming, setConfirming] = useState<QueueRow | null>(null);
  const [sending, setSending] = useState<QueueRow | null>(null);
  const [releasing, setReleasing] = useState<QueueRow | null>(null);
  const [refunding, setRefunding] = useState<{ row: QueueRow; mode: "refund" | "retry" } | null>(null);
  const [queue, setQueue] = useState<ConsolidatorQueueItem[] | null>(null);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [costing, setCosting] = useState<QueueRow | null>(null);
  const [outside, setOutside] = useState<QueueRow | null>(null);
  const [costsToRecord, setCostsToRecord] = useState<number | null>(null);
  const canRefund = Boolean(useMyAccess()?.can.flights_refunds);

  const load = useCallback(async () => {
    try {
      setData(await TicketingQueueService.list(filter, page));
      setError(null);
    } catch (e) {
      setError(ticketingErrorMessage(e));
    }
    // The tab's count, so a missing cost is seen from any tab
    TicketingQueueService.list("COST_TO_RECORD", 1).then((p) => setCostsToRecord(p.count)).catch(() => setCostsToRecord(null));
  }, [filter, page]);
  useEffect(() => { load(); }, [load]);

  const act = async (row: QueueRow, action: "resync" | "handoff") => {
    setBusy(`${row.id}-${action}`);
    try {
      const res = action === "resync" ? await TicketingQueueService.resync(row.id) : await TicketingQueueService.handoff(row.id);
      const messages: Record<string, string> = {
        ticketed: "All travellers are ticketed", partial: "Some travellers are ticketed", waiting: "No tickets yet",
        missing: "Amadeus no longer has this booking: it's now under Not ticketed in time (or, if a consolidator on another system has it, check with them)",
        handed_off: "Handed over to the consolidator", failed: "Handover failed: see the reason in the row", error: "Couldn't read the order from Amadeus",
        "schedule unchanged": "No schedule changes from the airline", "schedule changed": "The airline changed the schedule: see the booking",
        "schedule error": "Couldn't read the order from Amadeus", "schedule skipped": "Nothing to check",
      };
      showSuccessToast({ message: messages[res.result] ?? `Done (${res.result})` });
      load();
    } catch (e) {
      showErrorToast({ message: ticketingErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const showConsolidatorQueue = async () => {
    setQueueError(null);
    try {
      setQueue(await TicketingQueueService.consolidatorQueue());
    } catch (e) {
      const status = (e as { response?: { status?: number } })?.response?.status;
      setQueueError(status === 409
        ? "There's no queue to show: bookings are sent to consolidators by hand. A queue is only set when Flights → Ticketing settings → Handoff method is \"Automatic: place the booking on their queue\"."
        : ticketingErrorMessage(e));
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.count / 25)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings">
        {FILTERS.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => { setFilter(value); setPage(1); }}
            className={`rounded-full px-4 py-2 text-[13px] font-[500] border ${filter === value ? "bg-[#023E8A] text-white border-[#023E8A]" : "bg-white text-[#181818] border-[#DEDFE1]"}`}>
            {label}
            {value === "COST_TO_RECORD" && costsToRecord ? (
              <span aria-label={`${costsToRecord} to record`} className="ml-2 rounded-full bg-[#B45309] px-2 py-0.5 text-[11px] font-[600] text-white">
                {costsToRecord}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-[#4E4F52] -mt-3">{FILTERS.find(([value]) => value === filter)?.[2]}</p>
      <details className="text-[13px] text-[#4E4F52] -mt-3">
        <summary className="cursor-pointer text-[#023E8A] font-[500]">What the buttons do</summary>
        <dl className="mt-2 space-y-1.5">
          {ACTIONS.map(([name, text]) => (
            <div key={name}><dt className="inline font-[600] text-[#181818]">{name}: </dt><dd className="inline">{text}</dd></div>
          ))}
        </dl>
      </details>
      {error && <p role="alert" className="text-[14px] text-red-600">{error}</p>}

      <div className="border border-gray-300 rounded-lg overflow-x-auto bg-white">
        <table className="w-full min-w-[1000px]">
          <thead className="bg-[#F7F9FC]">
            <tr>
              <th className={th}>Booking</th><th className={th}>Status</th><th className={th}>Paid</th><th className={th}>Tickets</th>
              <th className={th}>Airline cancels if not ticketed<span className="block font-[400] text-[#4E4F52]">The airline drops the seats at this time if there&apos;s no ticket</span></th><th className={th}>Last checked</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.results.map((r) => (
              <tr key={r.id} className="border-t border-gray-100">
                <td className={td}>
                  <Link href={`/Dashboard/bookings/${r.legacy_id}?type=flights`} className="font-[600] text-[#023E8A] underline">{r.reference}</Link>
                  <div className="font-mono text-[#4E4F52]">PNR {r.pnr || "—"}</div>
                  <div className="text-[#4E4F52]">{r.customer}</div>
                </td>
                <td className={td}>
                  <span className={r.state === "NOT_TICKETED" ? "font-[600] text-red-600" : r.to_send ? "font-[600] text-[#B45309]" : ""}>{stateLabel(r)}</span>
                  {r.handoff_error && <div className="text-red-600 mt-1 max-w-[240px]">{r.handoff_error}</div>}
                  {r.refund?.status === "failed" && (
                    <div className="text-red-600 mt-1 max-w-[240px]">{r.refund.amount} {r.refund.currency}: {r.refund.failure_reason}</div>
                  )}
                  {r.refund?.amount_choice === "less_fee" && (
                    <div className="mt-1 text-[#4E4F52] max-w-[240px]">Less the Flutterwave fee: “{r.refund.choice_reason}”</div>
                  )}
                  {r.sent && (
                    <div className="mt-1 text-[#4E4F52] max-w-[240px]">
                      Sent by {r.sent.by}, {when(r.sent.at)}{r.sent.note ? ` · ${r.sent.note}` : ""}
                    </div>
                  )}
                  {r.airline_reference && r.manual && <div className="mt-1 text-[#4E4F52]">Customer&apos;s reference <span className="font-mono">{r.airline_reference}</span></div>}
                  {r.pnr_released && <div className="mt-1 text-[#4E4F52]">Our PNR released by {r.pnr_released.by}, {when(r.pnr_released.at)}</div>}
                  {r.can_release_pnr && <div className="mt-1 text-[#B45309] max-w-[240px]">Our PNR still holds the seats: release it</div>}
                  {filter === "COST_TO_RECORD" && (
                    <div className="mt-1 font-[600] text-[#B45309] max-w-[240px]">Consolidator cost not recorded · ticketed {when(r.ticketed_at)}</div>
                  )}
                  {r.state === "TICKETED" && (
                    <div className={`mt-1 ${r.in_void_window ? "text-[#2D9C5E]" : "text-[#4E4F52]"}`}>
                      {r.in_void_window ? "Void window open (today)" : "Void window closed"}
                    </div>
                  )}
                  {r.cancellation && (
                    <div className="mt-1 text-[#4E4F52] max-w-[240px]">
                      Asked {when(r.cancellation.requested_at)}
                      {r.cancellation.kind !== "VOID" && ` · estimate ${r.cancellation.estimate ?? "to be confirmed"}${r.cancellation.estimate ? ` ${r.paid_currency ?? ""}` : ""}`}
                      {r.cancellation.reason && <div>“{r.cancellation.reason}”</div>}
                    </div>
                  )}
                </td>
                <td className={td}>{r.paid_amount ?? r.amount} {r.paid_currency ?? r.currency}<div className="text-[#4E4F52]">{when(r.paid_at)} · {age(r.paid_at)} ago</div></td>
                <td className={td}>{r.tickets} of {r.travelers}</td>
                <td className={td}>
                  <span className={r.overdue ? "text-red-600 font-[600]" : ""}>{when(r.ticketing_deadline)}{r.overdue ? " · overdue" : ""}</span>
                  <div className="text-[#4E4F52]">Last ticketing date {r.last_ticketing_date ?? "—"}</div>
                </td>
                <td className={td}>{when(r.last_checked_at)}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy !== null} onClick={() => act(r, "resync")} title={ACTIONS[0][1]} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5 disabled:opacity-50">
                      {busy === `${r.id}-resync` ? "Checking…" : "Check now"}
                    </button>
                    {r.state === "PAID" && (
                      <button type="button" disabled={busy !== null} onClick={() => act(r, "handoff")} title={ACTIONS[1][1]} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5 disabled:opacity-50">
                        {busy === `${r.id}-handoff` ? "Handing over…" : "Hand over"}
                      </button>
                    )}
                    {r.manual && r.state === "TICKETING" && (
                      <>
                        <button type="button" onClick={() => setSending(r)} title={ACTIONS[4][1]}
                          className={r.to_send ? "bg-[#B45309] text-white rounded-[6px] px-3 py-1.5" : "border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5"}>
                          {r.to_send ? "Send" : "Send again"}
                        </button>
                        {r.send_details && (
                          <button type="button" onClick={() => copyText(r.send_details!)} title={ACTIONS[5][1]} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5">Copy details</button>
                        )}
                      </>
                    )}
                    {r.state === "NOT_TICKETED" && r.send_details && (
                      <button type="button" onClick={() => copyText(r.send_details!)} title={ACTIONS[5][1]} className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5">Copy details</button>
                    )}
                    {r.cost_recorded === false && r.ticketed_at && (
                      <button type="button" onClick={() => setCosting(r)} title="Choose the consolidator that issued the ticket and enter exactly what we paid them."
                        className="bg-[#B45309] text-white rounded-[6px] px-3 py-1.5">Record cost</button>
                    )}
                    {(r.state === "PAID" || r.state === "TICKETING" || r.state === "NOT_TICKETED") && (
                      <button type="button" onClick={() => setMarking(r)} title={ACTIONS[2][1]} className="bg-[#023E8A] text-white rounded-[6px] px-3 py-1.5">Enter tickets</button>
                    )}
                    {r.refund?.status === "failed" && (canRefund ? (
                      <button type="button" onClick={() => setRefunding({ row: r, mode: "retry" })} title={ACTIONS[7][1]} className="bg-[#023E8A] text-white rounded-[6px] px-3 py-1.5">Send refund again</button>
                    ) : (
                      <span className="text-[12px] text-[#4E4F52]">Sending a refund needs a role with both Flights Operations and Finance. Ask a flights supervisor.</span>
                    ))}
                    {r.state === "NOT_TICKETED" && (canRefund ? (
                      <button type="button" onClick={() => setRefunding({ row: r, mode: "refund" })} title={ACTIONS[6][1]} className="border border-red-600 text-red-600 rounded-[6px] px-3 py-1.5">Refund</button>
                    ) : (
                      <span className="text-[12px] text-[#4E4F52]">Refunding needs a role with both Flights Operations and Finance. Ask a flights supervisor.</span>
                    ))}
                    {r.can_record_outside_refund && canRefund && (
                      <button type="button" onClick={() => setOutside(r)}
                        title="You paid the customer back yourself (bank transfer, cash): record it so the booking closes and isn't refunded again."
                        className="border border-[#023E8A] text-[#023E8A] rounded-[6px] px-3 py-1.5">Refunded outside TravelMate</button>
                    )}
                    {r.can_release_pnr && (
                      <button type="button" onClick={() => setReleasing(r)} title={ACTIONS[8][1]} className="border border-red-600 text-red-600 rounded-[6px] px-3 py-1.5">Release our PNR</button>
                    )}
                    {r.state === "CANCELLATION_REQUESTED" && (canRefund ? (
                      <button type="button" onClick={() => setConfirming(r)} title={ACTIONS[3][1]} className="bg-[#023E8A] text-white rounded-[6px] px-3 py-1.5">Confirm cancellation</button>
                    ) : (
                      <span className="text-[12px] text-[#4E4F52]">Confirming a refund needs a role with both Flights Operations and Finance. Ask a flights supervisor.</span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            {data && data.results.length === 0 && (
              <tr><td className={td} colSpan={7}>Nothing here.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-3 text-[13px]">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="border rounded px-3 py-1 disabled:opacity-40">Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="border rounded px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      )}

      <section className="space-y-3" aria-labelledby="consolidator-queue-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="consolidator-queue-h" className="text-[16px] font-semibold text-[#181818]">On the consolidator&apos;s queue (Amadeus)</h2>
            <p className="text-[13px] text-[#4E4F52]">The bookings waiting in the consolidator&apos;s Amadeus queue right now. Use it to check a booking really reached them.</p>
          </div>
          <button type="button" onClick={showConsolidatorQueue} className="border border-[#023E8A] text-[#023E8A] rounded-[8px] px-4 py-2 text-[13px]">Show queue</button>
        </div>
        {queueError && <p role="alert" className="text-[13px] text-red-600">{queueError}</p>}
        {queue && (
          <ul className="text-[13px] space-y-1">
            {queue.map((q) => (
              <li key={q.pnr} className="font-mono">
                {[q.pnr, q.travelers?.join(", "), q.segments.join(", "), q.created_at].filter(Boolean).join(" · ")}
              </li>
            ))}
            {queue.length === 0 && <li className="text-[#4E4F52]">The queue is empty.</li>}
          </ul>
        )}
      </section>

      {confirming && (
        <ConfirmCancellationDialog row={confirming} onOpenChange={(o) => !o && setConfirming(null)} onSaved={load} />
      )}

      {sending && <MarkSentDialog row={sending} onOpenChange={(o) => !o && setSending(null)} onSaved={load} />}
      {releasing && <ReleasePnrDialog row={releasing} onOpenChange={(o) => !o && setReleasing(null)} onSaved={load} />}
      {refunding && (
        <RefundDialog
          bookingId={refunding.row.id}
          reference={refunding.row.reference}
          mode={refunding.mode}
          options={refunding.row.refund_options ?? null}
          currentAmount={refunding.row.refund ? `${refunding.row.refund.amount} ${refunding.row.refund.currency}` : undefined}
          onOpenChange={(o) => !o && setRefunding(null)}
          onDone={load}
        />
      )}

      {outside && (
        <RecordOutsideRefundDialog
          bookingId={outside.id}
          reference={outside.reference}
          paid={outside.paid_amount ?? outside.amount}
          currency={outside.paid_currency ?? outside.currency}
          settled={outside.paid_amount && outside.gateway_fee ? (Number(outside.paid_amount) - Number(outside.gateway_fee)).toFixed(2) : null}
          onOpenChange={(o) => !o && setOutside(null)}
          onSaved={load}
        />
      )}

      {costing && (
        <RecordCostDialog bookingId={costing.id} reference={costing.reference} onOpenChange={(o) => !o && setCosting(null)} onSaved={load} />
      )}

      {marking && (
        <MarkTicketedDialog
          open
          onOpenChange={(o) => !o && setMarking(null)}
          bookingId={marking.id}
          reference={marking.reference}
          travelerIds={Array.from({ length: marking.travelers }, (_, i) => String(i + 1))}
          askReference={(marking.manual && marking.sent?.system === "other") || marking.state === "NOT_TICKETED"}
          onSaved={load}
        />
      )}
    </div>
  );
};

export default TicketingQueue;
