"use client";
import React from "react";
import EditDialog from "@/components/molecues/cms/EditDialog";
import { useGetAllServices } from "@/hooks/api/cms";
import { useAuthContext } from "@/context/AuthContext";
import { useMyAccess } from "@/hooks/api/admin/access";

const NAMES: Record<string, string> = { flights: "Flights", airport_taxis: "Transfers", stays: "Hotels" };
const USED: Record<string, string> = {
  flights: "Used when no markup rule below matches a flight.",
  airport_taxis: "Used for transfers we sell ourselves when no markup rule matches.",
  stays: "Not used: the hotel partner sets the price.",
};

/** Pricing → Service commissions: the default markup per product (was under CMS). */
const CommissionsSection = () => {
  const { loading, data: services, refresh } = useGetAllServices({});
  const isSuperuser = Boolean(useAuthContext()?.user?.isSuperuser);
  const canEdit = isSuperuser || Boolean(useMyAccess()?.can.pricing);

  return (
    <section className="space-y-4" aria-labelledby="commissions-h">
      <div>
        <h2 id="commissions-h" className="text-[16px] lg:text-[18px] font-semibold text-[#181818]">Service commissions</h2>
        <p className="text-[14px] text-[#4E4F52]">
          The default markup for each product, in percent: added on top of the supplier&apos;s price when no markup rule
          matches. Example: a flight costs ₦500,000 from the airline, the commission is 10%, so the customer pays ₦550,000
          and we keep ₦50,000. Only Finance (and super admins) can change it.
        </p>
      </div>
      <div className="border border-gray-300 rounded-lg overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-white text-left text-[14px] font-[500] text-[#181818]">
              <th className="px-6 py-3">Product</th>
              <th className="px-6 py-3">Commission (%)</th>
              <th className="px-6 py-3">Where it applies</th>
              <th className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="text-center py-4">Loading…</td></tr>
            ) : services?.length > 0 ? (
              services.map((service) => (
                <tr key={service.id} className="border-t border-gray-200 text-[14px] text-[#181818] [&>*]:px-6 [&>*]:py-3">
                  <td>{NAMES[service.service_type] ?? service.service_type}</td>
                  <td>{service.percentage}</td>
                  <td className="text-[#4E4F52]">{USED[service.service_type] ?? ""}</td>
                  <td>
                    <div className="flex space-x-2 items-center cursor-pointer">
                      <img src="/assets/icons/mode_edit.svg" alt="" className="w-4 h-4 lg:w-5 lg:h-5" />
                      <EditDialog serviceId={service.id} refresh={refresh} canEdit={canEdit} />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={4} className="text-center py-4">No commissions set.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default CommissionsSection;
