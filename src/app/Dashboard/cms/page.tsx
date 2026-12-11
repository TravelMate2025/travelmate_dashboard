"use client";
import React from "react";
import Link from "next/link";

/** CMS: site content. Service commissions moved to Pricing (money is Finance's). */
const page = () => (
  <div className="p-4">
    <div className="space-y-6">
      <h1 className="lg:text-[20px] text-[16px] font-semibold text-[#181818]">Content</h1>
      <p className="text-[14px] text-[#4E4F52]">
        The information pages customers see: privacy policy, terms of use, about us and partners.
      </p>
      <div className="lg:px-12 py-3 cursor-pointer w-full bg-[#D5EBDF] rounded-lg text-center">
        <Link href="/Dashboard/cms/legal" className="uppercase text-[#2D9C5E]">
          Go to Information Policies
        </Link>
      </div>
      <div className="p-[12px] flex space-x-[10px] bg-[#CCD8E833] border-[#023E8A] border rounded-lg items-start">
        <img src="/assets/icons/in-fo.svg" alt="" />
        <p className="text-[14px] text-[#181818]">
          Looking for service commissions? They&apos;re now on the <strong>Pricing</strong> page, with the markup rules.
        </p>
      </div>
    </div>
  </div>
);

export default page;
