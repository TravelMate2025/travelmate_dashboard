import type React from "react";
import type { Metadata } from "next";
// import { Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "./providers";

// const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TravelMate - Booking Management",
  description: "Manage travel bookings efficiently",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <AppProviders>
          <div className="">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}

// className={inter.className}