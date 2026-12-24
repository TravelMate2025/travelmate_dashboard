import { FEATURES, type Product } from "@/config/features";
import type { Capability } from "@/hooks/api/admin/access";

export type NavigationItem = {
  icon: string;
  label: string;
  href: string;
  iconActive: string;
  requiresSuperuser?: boolean;
  /** Shown only to admins whose roles allow this (GET /api/admin/me/access/);
   *  a list means any one of them */
  requires?: Capability | Capability[];
  /** Shown only while this product is switched on (src/config/features.ts) */
  product?: Product;
};

const allNavItems: NavigationItem[] = [
  {
    icon: "/assets/icons/side-dashboard.svg",
    label: "Dashboard",
    href: "/Dashboard",
    iconActive: "/assets/icons/a-sidebar-dashboard.svg",
  },
  {
    icon: "/assets/icons/Side-user.svg",
    label: "Users",
    requires: "users",
    href: "/Dashboard/user",
    iconActive: "/assets/icons/a-sidebar-user.svg",
  },
  {
    icon: "/assets/icons/side-booking.svg",
    label: "Bookings",
    requires: "bookings",
    href: "/Dashboard/bookings",
    iconActive: "/assets/icons/a-sidebar-booking.svg",
  },
  {
    icon: "/assets/icons/side-cms.svg",
    label: "CMS",
    requires: "content",
    href: "/Dashboard/cms",
    iconActive: "/assets/icons/a-sidebar-cms.svg",
  },
  {
    icon: "/assets/icons/side-cms.svg",
    label: "Pricing",
    requires: "pricing",
    href: "/Dashboard/pricing",
    iconActive: "/assets/icons/a-sidebar-cms.svg",
  },
  {
    icon: "/assets/icons/side-cms.svg",
    label: "QR codes",
    requires: "content",
    href: "/Dashboard/qr-codes",
    iconActive: "/assets/icons/a-sidebar-cms.svg",
  },
  {
    icon: "/assets/icons/side-cms.svg",
    label: "Flights Home",
    requires: "content",
    href: "/Dashboard/flights-home",
    product: "flights",
    iconActive: "/assets/icons/a-sidebar-cms.svg",
  },
  {
    icon: "/assets/icons/side-cms.svg",
    label: "Flights Ticketing",
    requires: "flights_settings",
    href: "/Dashboard/flights-ticketing",
    product: "flights",
    iconActive: "/assets/icons/a-sidebar-cms.svg",
  },
  {
    icon: "/assets/icons/side-booking.svg",
    label: "Ticketing Queue",
    requires: "flights_operations",
    href: "/Dashboard/flights-ticketing-queue",
    product: "flights",
    iconActive: "/assets/icons/a-sidebar-booking.svg",
  },
  {
    icon: "/assets/icons/side-support.svg",
    label: "Customer Support",
    requires: ["chat", "tickets", "faq"],
    href: "/Dashboard/support",
    iconActive: "/assets/icons/a-sidebar-support.svg",
  },
  {
    icon: "/assets/icons/side-academy.svg",
    label: "Training",
    requires: "training",
    href: "/Dashboard/academy",
    iconActive: "/assets/icons/a-sidebar-academy.svg",
  },
  {
    icon: "/assets/icons/BellDark.svg",
    label: "Notifications",
    href: "/Dashboard/notification",
    iconActive: "/assets/icons/BellWhite.svg",
  },
  {
    icon: "/assets/icons/side-report.svg",
    label: "Report & Analytics",
    requires: "reports",
    href: "/Dashboard/reports",
    iconActive: "/assets/icons/a-sidebar-report.svg",
  },
  {
    icon: "/assets/icons/side-roles.svg",
    label: "Admin Roles",
    href: "/Dashboard/admin",
    iconActive: "/assets/icons/a-sidebar-role.svg",
    requiresSuperuser: true,
  },
  {
    icon: "/assets/icons/side-report.svg",
    label: "Staff Activity",
    href: "/Dashboard/staff-activity",
    iconActive: "/assets/icons/a-sidebar-report.svg",
    requiresSuperuser: true,
  },
];

/** The menu, without the pages of products that are switched off. */
export const navItems: NavigationItem[] = allNavItems.filter(
  (item) => !item.product || FEATURES[item.product]
);
