"use client";

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyAccess, type Capability } from "@/hooks/api/admin/access";

/** A page only some roles may open (CLAUDE.md → Access control). The menu
 *  hides it too, and the API checks again; this explains a direct link. */
export function AccessGate({ needs, area, children }: { needs: Capability; area: string; children: ReactNode }) {
  const access = useMyAccess();
  if (access === null) {
    return (
      <div className="p-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
      </div>
    );
  }
  if (access.is_superuser || access.can[needs]) return <>{children}</>;
  return (
    <div className="p-4">
      <div role="alert" className="max-w-xl space-y-2 rounded-lg border border-[#EBECED] bg-white p-6">
        <h1 className="text-[16px] font-semibold text-[#181818]">You don&apos;t have access to {area}</h1>
        <p className="text-[14px] text-[#4E4F52]">Your role doesn&apos;t include this part of the dashboard. Ask a super admin if you need it.</p>
      </div>
    </div>
  );
}
