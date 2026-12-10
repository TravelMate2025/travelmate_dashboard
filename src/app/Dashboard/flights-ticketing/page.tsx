"use client";
import ProductOff from "@/components/shared/ProductOff";
import React, { useCallback, useEffect, useState } from "react";
import TicketingSettingsForm from "@/components/pages/flights-ticketing/TicketingSettingsForm";
import ConsolidatorsSection, { apiMessage } from "@/components/pages/flights-ticketing/ConsolidatorsSection";
import { Consolidator, ConsolidatorService } from "@/services/flightsTicketing";

/** Flights → Ticketing settings (flights_plan.md F4): the one list of
 *  consolidators, then how bookings reach them. Super admins only; the
 *  backend enforces it. */
const FlightsTicketingPage = () => {
  const [consolidators, setConsolidators] = useState<Consolidator[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  // The consolidator automatic handoff uses (from the saved settings), marked in the list
  const [automaticId, setAutomaticId] = useState<number | null>(null);

  const loadConsolidators = useCallback(async () => {
    try {
      setConsolidators(await ConsolidatorService.list());
      setListError(null);
    } catch (e) {
      setListError(apiMessage(e));
    }
  }, []);
  useEffect(() => { loadConsolidators(); }, [loadConsolidators]);

  return (
    <div className="p-4 space-y-8">
      <div className="space-y-1">
        <h1 className="lg:text-[20px] text-[16px] font-semibold text-[#181818]">Flight ticketing settings</h1>
        <p className="text-[14px] text-[#4E4F52]">Who tickets our bookings, how a paid booking reaches them, and how long customers have to pay.</p>
      </div>
      <ConsolidatorsSection list={consolidators} error={listError} reload={loadConsolidators} automaticId={automaticId} />
      <div className="w-full h-[1px] bg-[#EBECED]" />
      <TicketingSettingsForm consolidators={consolidators ?? []} onLoaded={(s) => setAutomaticId(s.handoff_method === "manual" ? null : s.automatic_consolidator)} />
    </div>
  );
};

// Flights pricing, home content and ticketing: hidden while flights are off
const Page = () => (
  <ProductOff product="flights">
    <FlightsTicketingPage />
  </ProductOff>
);

export default Page;
