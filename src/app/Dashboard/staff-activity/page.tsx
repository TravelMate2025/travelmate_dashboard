"use client";
import React from "react";
import ActivityLog from "@/components/pages/staff-activity/ActivityLog";
import { StaffActivityShell } from "@/components/pages/staff-activity/common";

/** Staff Activity (super admins): what staff change in the dashboard (staff_activity_plan.md). */
const Page = () => (
  <StaffActivityShell>
    <ActivityLog />
  </StaffActivityShell>
);

export default Page;
