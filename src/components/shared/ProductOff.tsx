"use client";
import React from "react";
import { FEATURES, type Product } from "@/config/features";

const NAMES: Record<Product, string> = { flights: "Flights" };

/** A product page while the product is switched off (src/config/features.ts):
 *  a short explanation instead of a page whose requests would all fail. */
const ProductOff = ({ product, children }: { product: Product; children: React.ReactNode }) => {
  if (FEATURES[product]) return <>{children}</>;
  return (
    <div className="p-4">
      <div className="max-w-xl rounded-lg border border-[#EBECED] bg-white p-6 space-y-2">
        <h1 className="text-[16px] font-semibold text-[#181818]">{NAMES[product]} isn&apos;t launched yet</h1>
        <p className="text-[14px] text-[#4E4F52]">
          This page manages {NAMES[product].toLowerCase()}, which customers can&apos;t book yet. It opens here when{" "}
          {NAMES[product].toLowerCase()} launch. Until then, use the testing dashboard to try it.
        </p>
      </div>
    </div>
  );
};

export default ProductOff;
