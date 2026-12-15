"use client";
import React, { Suspense } from "react";
import MonthlySummary from "@/components/pages/staff-activity/MonthlySummary";
import { StaffActivityShell } from "@/components/pages/staff-activity/common";

/** Staff Activity → Monthly summary (super admins). The month-end email links here with ?month=. */
const Page = () => (
  <StaffActivityShell>
    <Suspense fallback={null}>
      <MonthlySummary />
    </Suspense>
  </StaffActivityShell>
);

export default Page;
