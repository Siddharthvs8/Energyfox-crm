"use client";
import { APP_SLUG } from "@/lib/config";
import { applyTheme } from "@/lib/themes";
import { initNightMode, applyNightMode, preferredNightMode } from "@/lib/nightMode";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getApiBase } from "@/lib/mock-data";
import Avatar from "@/components/Avatar";

// ── Premium SVG Icons ──────────────────────────────────────────────────────────
const Nav = {
  Dashboard: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  Leads: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  Campaigns: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    </svg>
  ),
  Tasks: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M9 11l3 3 8-8" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
    </svg>
  ),
  Meta: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M21 2H3v16h5l3 3 3-3h7V2z" /><path d="M12 8.5v5M8.5 11h7" />
    </svg>
  ),
  Team: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M13 16h-2a4 4 0 00-4 4H3" /><circle cx="9" cy="9" r="4" />
      <path d="M21 20a4 4 0 00-4-4h-1" /><circle cx="17" cy="9" r="3" />
    </svg>
  ),
  Billing: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
      <line x1="6" y1="15" x2="10" y2="15" />
    </svg>
  ),
  Admin: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Activity: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M12 8v4l3 2" /><circle cx="12" cy="12" r="9" />
      <path d="M3.05 11a9 9 0 0 1 .5-2" />
    </svg>
  ),
  Settings: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  ),
  Products: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
      <line x1="7" y1="7" x2="7.01" y2="7"></line>
    </svg>
  ),
  Menu: () => (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
  Close: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  ),
  Logout: () => (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  Alert: () => (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  AIManager: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M12 2a7 7 0 017 7c0 2.38-1.19 4.47-3 5.74V17a3 3 0 01-3 3h-2a3 3 0 01-3-3v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 017-7z" />
      <path d="M9 21v1M15 21v1M12 2v3" />
    </svg>
  ),
  Bell: () => (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  ),
  MyPerformance: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  Meeting: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M12 2a7 7 0 017 7c0 2.38-1.19 4.47-3 5.74V17a3 3 0 01-3 3h-2a3 3 0 01-3-3v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 017-7z"/>
      <circle cx="12" cy="9" r="2" />
    </svg>
  ),
  Leaderboard: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M6 9H4.5a1.5 1.5 0 010-3H6m0 3V4a1 1 0 011-1h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1v-5m0-6V9m12-3v12M14 6v12" />
      <path d="M18 9h1.5a1.5 1.5 0 000-3H18" />
    </svg>
  ),
  // The company itself, and how it is doing: an office block with a rising
  // trend over it. Distinct from Leaderboard and My Performance, which sit a
  // few rows away and both already read as charts.
  CompanyPerformance: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M3 21h18" />
      <path d="M4 21V6a1 1 0 011-1h6a1 1 0 011 1v15" />
      <path d="M7 9h2M7 13h2M7 17h2" />
      <path d="M15 21v-6.5" />
      <path d="M15 11l3-3 3 3" />
      <path d="M18 8v6.5" />
    </svg>
  ),
  Phone: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" viewBox="0 0 24 24">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l2.27-2.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
    </svg>
  ),
  Automation: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  ),
  // A lead that became a customer. Its own icon because Converted Leads sat
  // under the same trophy as Closed Deals, one above the other in the sidebar,
  // and two adjacent items with one icon are two items nobody can tell apart.
  // The trophy stays with Closed Deals, where the win actually is.
  Converted: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
      <circle cx="9" cy="7" r="4"></circle>
      <polyline points="16 11 18 13 22 9"></polyline>
    </svg>
  ),
  Trophy: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M6 9H4.5a2.5 2.5 0 010-5H6"></path>
      <path d="M18 9h1.5a2.5 2.5 0 000-5H18"></path>
      <path d="M4 22h16"></path>
      <path d="M10 14.66V17c0 1.1-.9 2-2 2H6"></path>
      <path d="M14 14.66V17c0 1.1.9 2 2 2h2"></path>
      <path d="M18 4H6v5c0 3.31 2.69 6 6 6s6-2.69 6-6V4z"></path>
    </svg>
  ),
  Rewards: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M19 12v7a2 2 0 01-2 2H7a2 2 0 01-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 010-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 010 5" />
    </svg>
  ),
  Referral: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M15 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
      <path d="M20 8v6M23 11h-6" />
    </svg>
  ),
  Inventory: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
    </svg>
  ),
  Vendor: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="1" y="3" width="15" height="13" rx="1" /><path d="M16 8h4l3 3v5h-7V8z" />
      <circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  ),
  Quote: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" />
      <path d="M9 13h6M9 17h4" />
    </svg>
  ),
  SalesOrder: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
    </svg>
  ),
  PurchaseOrder: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" /><path d="M9 14l2 2 4-4" />
    </svg>
  ),
  Works: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 7v7M12 7v10M16 7v4" />
    </svg>
  ),
  Sun: () => (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  Moon: () => (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),
  StockIn: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M12 17V3" /><path d="m6 11 6 6 6-6" /><path d="M19 21H5" />
    </svg>
  ),
  StockOut: () => (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M12 7v14" /><path d="m18 13-6-6-6 6" /><path d="M19 3H5" />
    </svg>
  ),
  Caret: () => (
    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
};

// Module key (from /api/leads/module-counts/) -> the name used in the "new work"
// popup. The keys match each module's route, so the badge maps by href.
// Roles that exist only on the wholesale side — they get the B2B view and no
// toggle. Mirrors users.models.B2B_ONLY_ROLES.
const B2B_ONLY_ROLES = ["store_manager", "store_keeper", "accounts_b2b"];

// Who gets the Closed Deals board: the sales side of the house — the people who
// win the business and the people who manage them. The read-only spectator is
// added separately. Mirrors leads.access.CLOSED_DEALS_ROLES.
// Who may open Company Performance. The top of the house — it reports every
// branch's and every person's revenue — and the sales manager, whose people
// bring that revenue in. Mirrors leads.access.COMPANY_PERFORMANCE_ROLES; the
// spectator is added separately.
const COMPANY_PERFORMANCE_ROLES = ["superadmin", "admin", "coo", "sales_manager"];

// The sales manager's modules: the sales side of the house, and none of the
// desks behind it or the admin screens. Mirrors users.models.SALES_MANAGER_MODULES,
// plus the four that have no permission key there — Tasks and Referral Rewards,
// which are everyone's, and Rewards and Manager, granted at their own doors.
// Inventory is the group: its quotations are theirs to change, the rest to read
// (RetailInventoryAccess on the server). Team is read-only to them as well.
// Automations and the AI Manager are how leads are handed out automatically,
// which is theirs to run (leads.access.can_run_auto_assign).
const SALES_MANAGER_HREFS = [
  "/", "/leads", "/converted", "/closed-deals", "/calls", "/tasks", "/leaderboard",
  "/rewards", "/referral-rewards", "/company-performance", "/manager", "/team", "/branches",
  "/automations", "/ai-manager",
];

const CLOSED_DEALS_ROLES = [
  "superadmin", "admin", "coo", "sales_manager", "leads_manager",
  "branch_manager", "bde", "tele_caller",
];

// Who gets Works: the three desks that own a stage in the middle of the
// pipeline, since the page is split at the viewer's own stage. Mirrors
// leads.works.DESKS.
const WORKS_ROLES = ["documentation_manager", "accounts_manager", "project_manager"];

// The four modules a field user touches every day. On a phone they are the
// bottom tab bar and everything else stays behind the hamburger, so the work a
// BDE actually does is one thumb-reach away. Order is the order of the tabs.
// Each href must exist in `allNavItems` below — the tabs are filtered through
// the same role rules as the sidebar, so a role without Calls gets three tabs
// rather than one that answers 403.
const TAB_BAR_HREFS = ["/", "/leads", "/calls", "/tasks"];

const MODULE_LABELS: Record<string, string> = {
  "leads": "Leads",
  "documentation": "Documentation Stage 1",
  "documentation-stage2": "Documentation Stage 2",
  "discom-followup": "Discom Follow-up",
  "warranty": "Warranty",
  "accounts": "Accounts",
  "accounts/partially-paid": "Partially Paid",
  "accounts/fully-paid": "Fully Paid",
  "accounts/completed": "Completed Projects",
  "purchase": "Purchase & Logistics",
  "project": "Project",
  "project-overdue": "Overdue Projects",
  "liasoning": "Liasoning",
  "periodic-maintenance": "Periodic Maintenance",
};

// What the items in a module are called, where "customers" would read wrongly.
// A maintenance reminder is about a visit falling due, not a new customer.
const MODULE_NOUNS: Record<string, [string, string]> = {
  "periodic-maintenance": ["visit due", "visits due"],
  "project-overdue": ["overdue project", "overdue projects"],
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const domain = APP_SLUG;
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userName, setUserName] = useState("User");
  const [subscription, setSubscription] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [popups, setPopups] = useState<any[]>([]);
  const [activePopup, setActivePopup] = useState<any>(null);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [toasts, setToasts] = useState<any[]>([]);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  // B2C (the whole CRM) vs B2B (wholesale — stock only, no lead pipeline).
  // A view mode, not a permission: the switch is limited to the super admin and
  // the COO, and every module it reveals still enforces its own access on the
  // server — see IsStockKeeper.
  const [bizMode, setBizMode] = useState<"b2c" | "b2b">("b2c");
  const [night, setNight] = useState(false);
  // Signing out is easy to hit by accident next to the theme toggle, so it asks first.
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Store manager / store keeper / accounts B2B work the wholesale side only.
  const isB2BOnly = B2B_ONLY_ROLES.includes(currentUser?.role);
  // A spectator watches the whole company and changes none of it: every module
  // an admin can open, and no working button inside them. `read_only` comes
  // from /users/me/ so the client and the server agree on who this is.
  const isSpectator = !!currentUser?.read_only;
  // Company-wide module visibility. The nav asked "is_staff or is_general
  // manager?" in a dozen places; the spectator has neither flag on purpose (they
  // are what the write gates read), so the question is asked through this instead.
  const seesAllModules = currentUser?.is_staff || currentUser?.is_general_manager || isSpectator;
  // The wholesale side is a separate business, not another admin screen — only
  // the super admin and the COO cross between the two. A spectator watches both.
  const canSwitchBiz = ["superadmin", "coo"].includes(currentUser?.role) || isSpectator;

  // Restore the saved mode once we know who is logged in. B2B-only staff are
  // pinned there; anyone else without the switch is put back into B2C, which
  // also drops a stale "b2b" left behind by a role change.
  useEffect(() => {
    if (!currentUser) return;
    if (B2B_ONLY_ROLES.includes(currentUser.role)) { setBizMode("b2b"); return; }
    const saved = localStorage.getItem(`${domain}_biz_mode`);
    setBizMode(canSwitchBiz && saved === "b2b" ? "b2b" : "b2c");
  }, [currentUser, domain, canSwitchBiz]);

  // Someone in B2B who lands on a B2C route (a bookmark, a back button, a link
  // in a notification) is sent to the only module the mode carries.
  useEffect(() => {
    if (bizMode !== "b2b") return;
    // Tasks and Referral Rewards too: every role has those.
    const allowed = [`/inventory`, `/team`, `/tasks`, `/referral-rewards`];
    if (!allowed.some(p => pathname === p || pathname.startsWith(`${p}/`))) router.replace(`/inventory`);
  }, [bizMode, pathname, router]);

  const switchMode = (mode: "b2c" | "b2b") => {
    if (mode === bizMode) return;
    setBizMode(mode);
    localStorage.setItem(`${domain}_biz_mode`, mode);
    setSidebarOpen(false);
    // B2B only carries Inventory, so land there rather than on a page whose nav
    // entry has just disappeared.
    router.push(mode === "b2b" ? `/inventory` : `/`);
  };

  // Apply the cached accent theme immediately on mount (avoids a flash before
  // the subscription fetch resolves and re-applies the authoritative value).
  useEffect(() => {
    applyTheme(localStorage.getItem(`${domain}_theme`));
  }, [domain]);

  // Night mode: restore the saved choice (or follow the OS on a first visit).
  useEffect(() => {
    initNightMode();
    setNight(preferredNightMode());
  }, []);

  const doLogout = () => {
    localStorage.removeItem(`${domain}_access`);
    localStorage.removeItem(`${domain}_refresh`);
    setConfirmLogout(false);
    router.push(`/login`);
  };

  const toggleNight = () => {
    const next = !night;
    setNight(next);
    applyNightMode(next);
  };

  // When popups change, ensure an active popup is set
  useEffect(() => {
    if (popups.length > 0 && !activePopup) {
      setActivePopup(popups[0]);
    }
  }, [popups, activePopup]);

  const dismissPopup = () => {
    setPopups(prev => prev.slice(1));
    setActivePopup(null);
  };

  React.useEffect(() => {
    const token = localStorage.getItem(`${domain}_access`);
    if (!token && !pathname.endsWith("/login")) {
      router.push(`/login`);
      return;
    }
    const savedName = localStorage.getItem(`${domain}_username`);
    if (savedName) setUserName(savedName);
    if (token) {
      fetch(`${getApiBase(domain)}/api/subscription/`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => r.json())
        .then(d => {
          setSubscription(d);
          applyTheme(d.theme);
          if (d.theme) localStorage.setItem(`${domain}_theme`, d.theme);
        })
        .catch(() => {});
      // Fetch current user role
      fetch(`${getApiBase(domain)}/api/users/me/`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => r.json())
        .then(d => {
          setCurrentUser(d);
          if (d.first_name) setUserName(d.first_name);
          // Documentation team lands on their own view, not the sales dashboard.
          if (["documentation_staff", "documentation_manager"].includes(d.role) && window.location.pathname === "/") {
            router.replace("/documentation");
          }
          // The accounts team lands on the accounts queue.
          if (["accounts_staff", "accounts_manager"].includes(d.role) && window.location.pathname === "/") {
            router.replace("/accounts");
          }
          // Purchase staff land on the purchase & logistics queue.
          if (d.role === "purchase_staff" && window.location.pathname === "/") {
            router.replace("/purchase");
          }
          // Project manager lands on the project queue.
          if (d.role === "project_manager" && window.location.pathname === "/") {
            router.replace("/project");
          }
          // Liasoning officer lands on the Liasoning & Service queue.
          if (d.role === "liasoning_officer" && window.location.pathname === "/") {
            router.replace("/liasoning");
          }
        })
        .catch(() => {});
    }

    // Global interceptor for 401 Unauthorized errors
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      const response = await originalFetch.apply(this, args);
      if (response.status === 401 && !window.location.pathname.endsWith("/login")) {
        localStorage.removeItem(`${domain}_access`);
        localStorage.removeItem(`${domain}_refresh`);
        window.location.href = `/login`;
        return Promise.reject(new Error("Unauthorized API Error"));
      }
      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, [domain, pathname, router]);

  // ── Notification Polling ──
  const fetchNotifications = useCallback(async () => {
    const tk = localStorage.getItem(`${domain}_access`);
    if (!tk) return;
    try {
      // Popups first: asking for them is what creates the reminders that are
      // due (task reminders, target nudges), so the count and the list asked
      // for after them already include whatever just popped up.
      const popupsR = await fetch(`${getApiBase(domain)}/api/ai-manager/popups/`, { headers: { Authorization: `Bearer ${tk}` } });
      const [countR, listR] = await Promise.all([
        fetch(`${getApiBase(domain)}/api/ai-manager/notifications/unread_count/`, { headers: { Authorization: `Bearer ${tk}` } }),
        fetch(`${getApiBase(domain)}/api/ai-manager/notifications/?limit=10`, { headers: { Authorization: `Bearer ${tk}` } }),
      ]);
      if (countR.ok) {
        const d = await countR.json();
        const newCount = d.count || 0;
        // Show toast for newly arrived notifications
        if (newCount > unreadCount && unreadCount > 0) {
          setToasts(prev => [...prev, { id: Date.now(), message: `${newCount - unreadCount} new notification(s)` }]);
        }
        setUnreadCount(newCount);
      }
      if (listR.ok) {
        const data = await listR.json();
        setNotifications(Array.isArray(data) ? data.slice(0, 10) : (data.results || []).slice(0, 10));
      }
      if (popupsR.ok) {
        const newPopups = await popupsR.json();
        if (Array.isArray(newPopups) && newPopups.length > 0) {
          setPopups(prev => [...prev, ...newPopups]);
        }
      }
    } catch {}
  }, [domain, unreadCount]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // ── Per-module work counts (sidebar badges + "new work" popup) ──
  // The badge shows how many items in that module are still waiting on this
  // user; when a count grows between polls, that's new work arriving for them.
  const [moduleCounts, setModuleCounts] = useState<Record<string, number>>({});
  const prevCountsRef = useRef<Record<string, number> | null>(null);
  const prevAssignedRef = useRef<Record<string, number> | null>(null);
  // New work waiting on this user — shown as a centre-screen modal. Every role
  // that does the work gets it, for every module they're responsible for
  // (`mine` only decides the wording); admins get toasts instead — see
  // modalMuted below.
  const [assignAlert, setAssignAlert] = useState<{ key: string; added: number; mine: boolean } | null>(null);
  // Read synchronously inside the poll: a modal already on screen must not be
  // swapped out from under the user, or the first item is never announced.
  const alertOpenRef = useRef(false);
  useEffect(() => { alertOpenRef.current = !!assignAlert; }, [assignAlert]);

  // What we have already popped for this person, on this browser. Persisted so
  // work that lands while they're logged out still raises the modal at next
  // login instead of being silently absorbed into the badge — and so a refresh
  // doesn't re-nag about the same backlog. Keyed per user: two people sharing a
  // browser must not inherit each other's baseline.
  const alertedKey = currentUser?.id ? `${domain}_alerted_counts_${currentUser.id}` : null;

  // Admins and super admins oversee every module at once, so the blocking modal
  // would fire at them constantly for work that isn't theirs to do. They still
  // get the corner toasts and the sidebar badges.
  const modalMuted = !!currentUser?.is_staff;

  const fetchModuleCounts = useCallback(async () => {
    const tk = localStorage.getItem(`${domain}_access`);
    // Wait for /users/me — without the id there's no per-user baseline to
    // compare against, and guessing one would either spam or swallow the popup.
    if (!tk || !alertedKey) return;
    try {
      const r = await fetch(`${getApiBase(domain)}/api/leads/module-counts/`, {
        headers: { Authorization: `Bearer ${tk}` },
      });
      if (!r.ok) return;
      const data = await r.json();
      const next: Record<string, number> = data.counts || {};
      const nextAssigned: Record<string, number> = data.assigned || {};

      let baseline = prevCountsRef.current;
      if (!baseline) {
        try { baseline = JSON.parse(localStorage.getItem(alertedKey) || "{}"); }
        catch { baseline = {}; }
      }

      // Anything that grew is new work for this user. Counts are already
      // "unseen" server-side, so a fresh browser starts from zero and the whole
      // outstanding backlog is announced once.
      const grown = Object.entries(next)
        .filter(([k, v]) => v > (baseline![k] ?? 0))
        .map(([k, v]) => ({ key: k, added: v - (baseline![k] ?? 0), mine: (nextAssigned[k] ?? 0) > 0 }));

      if (grown.length) {
        // One modal at a time, however many customers it covers — a bulk
        // assignment of 50 leads is a single "50 new customers" popup, not 50.
        // If one is still open, everything becomes a toast rather than replacing it.
        const inModal = (modalMuted || alertOpenRef.current) ? null : grown[0];
        if (inModal) { setAssignAlert(inModal); alertOpenRef.current = true; }
        const rest = grown.filter(g => g !== inModal);
        if (rest.length) {
          setToasts(t => [...t, ...rest.map(g => ({
            id: `${Date.now()}-${g.key}`,
            message: `${g.added} new ${(MODULE_NOUNS[g.key] || ["item", "items"])[g.added === 1 ? 0 : 1]} in ${MODULE_LABELS[g.key] || g.key}`,
            href: `/${g.key}`,
          }))]);
        }
      }
      // Announced (or nothing to announce) — this reading becomes the baseline.
      localStorage.setItem(alertedKey, JSON.stringify(next));
      prevCountsRef.current = next;
      prevAssignedRef.current = nextAssigned;
      setModuleCounts(next);
    } catch { /* keep the previous badges */ }
  }, [domain, alertedKey, modalMuted]);

  useEffect(() => {
    fetchModuleCounts();
    const interval = setInterval(fetchModuleCounts, 60000);
    return () => clearInterval(interval);
  }, [fetchModuleCounts]);

  // ── KSEB feasibility reminder ──
  // The BDE's own task, and it is time-bound (due 2 days after the PO is
  // signed), so it is nagged rather than badged: once on arrival and every few
  // hours after, until nothing is outstanding.
  const FEASIBILITY_NAG_MS = 4 * 60 * 60 * 1000;
  const [feasibilityDue, setFeasibilityDue] = useState<any>(null);
  // Last time this user was shown it, kept per user so a shared browser does not
  // let one person's dismissal silence another's reminder.
  const nagKey = currentUser?.id ? `${domain}_feasibility_nagged_${currentUser.id}` : null;

  const checkFeasibility = useCallback(async () => {
    const tk = localStorage.getItem(`${domain}_access`);
    if (!tk || !nagKey || currentUser?.role !== "bde") return;
    try {
      const r = await fetch(`${getApiBase(domain)}/api/leads/feasibility-pending/`, {
        headers: { Authorization: `Bearer ${tk}` },
      });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.count) {
        // Nothing outstanding — clear the clock so the next one nags at once.
        localStorage.removeItem(nagKey);
        setFeasibilityDue(null);
        return;
      }
      const last = Number(localStorage.getItem(nagKey) || 0);
      if (Date.now() - last >= FEASIBILITY_NAG_MS) setFeasibilityDue(d);
    } catch { /* offline: try again on the next tick */ }
  }, [domain, nagKey, currentUser?.role]);

  useEffect(() => {
    checkFeasibility();
    // Re-checked on the hour rather than only every 4h, so the popup appears
    // promptly once the window opens even on a tab left running all day.
    const t = setInterval(checkFeasibility, 15 * 60 * 1000);
    return () => clearInterval(t);
  }, [checkFeasibility]);

  const dismissFeasibility = () => {
    if (nagKey) localStorage.setItem(nagKey, String(Date.now()));
    setFeasibilityDue(null);
  };

  // Opening a customer inside a module marks it seen, so it stops counting
  // towards that module's badge; then refresh the badges.
  useEffect(() => {
    const tk = localStorage.getItem(`${domain}_access`);
    if (!tk) return;
    // Detail routes look like /module/<id> or /accounts/partially-paid/<id>.
    const m = pathname.match(/^\/(.+)\/(\d+)$/);
    const moduleKey = m?.[1];
    const leadId = m?.[2];
    const markSeen = async () => {
      // A spectator leaves no trace: marking a customer seen is a write, and the
      // server would refuse it. Skip straight to refreshing the badges.
      if (moduleKey && leadId && MODULE_LABELS[moduleKey] && !isSpectator) {
        // Some detail pages serve more than one queue: accounts has three, and an
        // overdue project opens on the ordinary project page.
        const modules = moduleKey === "accounts"
          ? ["accounts", "accounts/partially-paid", "accounts/fully-paid", "accounts/completed"]
          : moduleKey === "project"
            ? ["project", "project-overdue"]
            : [moduleKey];
        try {
          await fetch(`${getApiBase(domain)}/api/leads/${leadId}/seen/`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${tk}` },
            body: JSON.stringify({ modules }),
          });
        } catch { /* the badge just stays until the next visit */ }
      }
      fetchModuleCounts();
    };
    markSeen();
  }, [pathname, isSpectator]); // eslint-disable-line react-hooks/exhaustive-deps



  // The drawer scrolls its own list; the page behind it must stay put, or the
  // body scrolls under the overlay and the user loses their place on close.
  useEffect(() => {
    document.documentElement.classList.toggle("drawer-open", sidebarOpen);
    return () => document.documentElement.classList.remove("drawer-open");
  }, [sidebarOpen]);

  // Any navigation closes the drawer — including a back gesture, which no
  // onClick on a link would catch.
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  // Auto-dismiss toasts
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => setToasts(prev => prev.slice(1)), 4000);
    return () => clearTimeout(timer);
  }, [toasts]);

  const markAllRead = async () => {
    const tk = localStorage.getItem(`${domain}_access`);
    if (!tk) return;
    await fetch(`${getApiBase(domain)}/api/ai-manager/notifications/mark_read/`, {
      method: 'POST', headers: { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' }, body: '{}',
    });
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };


  const allNavItems: any[] = [
    { href: `/`,               label: "Dashboard",       Icon: Nav.Dashboard, exact: true },
    { href: `/leads`,         label: "Leads",           Icon: Nav.Leads, leadsDeskFeature: true },
    { href: `/converted`,     label: "Converted Leads", Icon: Nav.Converted },
    // leadsDeskFeature so the leads manager's focused sidebar keeps it — that
    // role is on the closed-deals list, and its early return would drop the item.
    { href: `/closed-deals`,  label: "Closed Deals",    Icon: Nav.Trophy, closedDealsFeature: true, leadsDeskFeature: true, perm: "closed-deals" },
    { href: `/campaigns`,     label: "Campaigns",       Icon: Nav.Campaigns, managerFeature: true, leadsDeskFeature: true },
    { href: `/calls`,         label: "Calls",           Icon: Nav.Phone },
    // Anyone can be given a task, so everyone has the module.
    { href: `/tasks`,         label: "Tasks",           Icon: Nav.Tasks, everyoneFeature: true, inB2B: true },
    { inventoryGroup: true },
    { href: `/leaderboard`,    label: "Leaderboard",     Icon: Nav.Leaderboard },
    { href: `/rewards`,       label: "Rewards",         Icon: Nav.Rewards, rewardsFeature: true },
    // Anyone on the staff can refer a customer, so everyone gets this one.
    { href: `/referral-rewards`, label: "Referral Rewards", Icon: Nav.Referral, everyoneFeature: true, inB2B: true },
    { href: `/my-performance`,label: "My Performance",  Icon: Nav.MyPerformance, hideForManager: true },
    { href: `/team-performance`,label: "Team Performance",Icon: Nav.Team, managerOnly: true },
    { href: `/company-performance`, label: "Company Performance", Icon: Nav.CompanyPerformance,
      companyPerformance: true, perm: "company-performance" },
    { href: `/manager`,       label: "Manager",         Icon: Nav.Admin, managerFeature: true },
    { href: `/automations`,   label: "Automations",    Icon: Nav.Automation, adminOnly: true },
    // Auto-assign on/off and how leads are shared out — the strategy the
    // "AI Auto-Assign" automation action follows — plus targets and meetings.
    // The page was only reachable by typing its address; admins and general
    // managers get it as before (IsAdminOrGeneralManager), and the sales
    // manager through SALES_MANAGER_HREFS.
    { href: `/ai-manager`,    label: "AI Manager",     Icon: Nav.AIManager, adminOnly: true },
    { href: `/meta`,          label: "Meta Integration",Icon: Nav.Meta, strictAdminOnly: true, leadsDeskFeature: true },
    { href: `/team`,          label: "Team",            Icon: Nav.Team, inB2B: true },
    { href: `/branches`,      label: "Branches",        Icon: Nav.Admin, adminOnly: true },
    // Placed above the desks' own modules, so it heads each of their sidebars:
    // it is the overview their queue sits inside.
    { href: `/works`,         label: "Works",           Icon: Nav.Works, worksFeature: true },
    { href: `/documentation`, label: "Documentation Stage 1", Icon: Nav.Quote, docFeature: true },
    // The read-only tracker sits directly above Stage 2: for everyone who sees
    // it (admins and general managers — the doc team have their own queue and
    // never see this row) it is the overview the two stages hang under.
    { href: `/documentation-status`, label: "Documentation", Icon: Nav.Quote, docTracker: true },
    { href: `/documentation-stage2`, label: "Documentation Stage 2", Icon: Nav.Quote, docStage2Feature: true },
    { href: `/warranty`,      label: "Warranty",         Icon: Nav.Quote, warrantyFeature: true },
    { href: `/feasibility`,   label: "KSEB Feasibility", Icon: Nav.Tasks, feasibilityFeature: true },
    { href: `/accounts`,      label: "Accounts",        Icon: Nav.Billing, accountsFeature: true },
    { href: `/accounts/partially-paid`, label: "Partially Paid", Icon: Nav.MyPerformance, paymentBucketFeature: true },
    { href: `/accounts/fully-paid`, label: "Fully Paid",   Icon: Nav.Trophy, paymentBucketFeature: true },
    { href: `/accounts/completed`, label: "Completed Projects", Icon: Nav.Tasks, completedProjectsFeature: true },
    { href: `/purchase`,      label: "Purchase & Logistics", Icon: Nav.Inventory, purchaseFeature: true },
    { href: `/accounts`,      label: "Accounts",        Icon: Nav.Billing, purchaseAccountsView: true },
    { href: `/project`,       label: "Project",         Icon: Nav.PurchaseOrder, pmFeature: true },
    { href: `/project-overdue`, label: "Overdue Projects", Icon: Nav.Alert, pmFeature: true },
    { href: `/service`,       label: "Service",         Icon: Nav.Tasks, pmFeature: true },
    { href: `/team-stats`,    label: "Team Stats",      Icon: Nav.Leaderboard, pmFeature: true },
    { href: `/liasoning`,     label: "Liasoning",        Icon: Nav.Tasks, liasoningFeature: true },
    { href: `/discom-followup`, label: "Discom Follow-up", Icon: Nav.Alert, liasoningFeature: true },
    { href: `/periodic-maintenance`, label: "Periodic Maintenance", Icon: Nav.Settings, liasoningFeature: true },
    { href: `/emergency-service`, label: "Emergency Service", Icon: Nav.Alert, liasoningFeature: true },
    { href: `/activity-log`,  label: "Activity Log",    Icon: Nav.Activity, adminAndSuperOnly: true },
    { href: `/settings`,      label: "Settings",        Icon: Nav.Settings, adminOnly: true },
  ];

  // Documentation team (staff/manager) get a focused view — the documentation
  // modules; the manager also gets KSEB Feasibility and Liasoning & Service.
  const isDocOnly = ["documentation_staff", "documentation_manager"].includes(currentUser?.role);
  // Accounts staff get a focused view — only the Accounts page.
  const isAccountsOnly = ["accounts_staff", "accounts_manager"].includes(currentUser?.role);
  // Purchase staff get a focused view — only the Purchase & Logistics page.
  const isPurchaseOnly = currentUser?.role === "purchase_staff";
  // Project manager gets a focused view — Project, Service and Team Stats.
  const isPmOnly = currentUser?.role === "project_manager";
  // Liasoning officer gets a focused view — only the Liasoning & Service module.
  const isLiasoningOnly = currentUser?.role === "liasoning_officer";
  // Leads manager runs the lead book: Leads, Campaigns and where leads come from.
  const isLeadsDeskOnly = currentUser?.role === "leads_manager";
  // Sales manager runs the sales side: exactly the modules in SALES_MANAGER_HREFS.
  const isSalesManager = currentUser?.role === "sales_manager";

  // A custom user type reaches exactly the modules ticked on its role in
  // Settings → Roles & Permissions. `permissions` holds those keys, which are
  // the same slugs as the nav hrefs, so the match is mechanical.
  const onCustomRole = currentUser?.role === "custom";
  const grantedPerms: string[] = currentUser?.permissions || [];
  const permKeyFor = (item: any) =>
    item.perm || (item.href === `/` ? "dashboard" : String(item.href || "").replace(/^\//, ""));

  // B2B is the stock register, so its staff always have the group. On the retail
  // side it is the admin/GM module it always was.
  //
  // A BDE and a tele caller get one entry in it, read-only: Project, the
  // catalogue they quote from. They raise the quotation itself from a lead's own
  // page, which needs no sidebar entry. The server draws the same line
  // (RetailInventoryAccess: `open_to_quoting_roles`, and `quoting_roles_read_only`
  // on projects); if this changes, change that too, or a module hidden here
  // stays open to a call.
  const projectsOnly = !isB2BOnly && bizMode !== "b2b" && !onCustomRole
    && ["bde", "tele_caller"].includes(currentUser?.role);
  const canSeeInventory = isB2BOnly || bizMode === "b2b"
    ? true
    : onCustomRole
      ? grantedPerms.includes("inventory")
      : seesAllModules || projectsOnly;

  // Manager features visible to manager, general manager, and admin
  const visibleItems = allNavItems.filter(item => {
    if (item.inventoryGroup) {
      return canSeeInventory;
    }
    // What every role has, whatever else it is limited to: Tasks (anyone can be
    // given one) and Referral Rewards (anyone can refer a customer). Decided
    // before any of the rules below, so a custom user type, the focused desks
    // and the wholesale side all keep them. The server answers every signed-in
    // user for both (tasks.views.TaskViewSet, rewards.views.ReferralRewardsView),
    // each scoped to what that person may see.
    if (item.everyoneFeature) {
      return true;
    }
    // Custom user types are decided purely by their permission list — none of
    // the role flags below apply to them.
    if (onCustomRole) {
      return grantedPerms.includes(permKeyFor(item));
    }
    if (bizMode === "b2b") {
      return !!item.inB2B;   // wholesale side is Inventory (the group, above) + Team
    }
    // The role keeps the general-manager flag, which every rule below reads as
    // "sees everything" — so its list is decided here, ahead of them. The order
    // stays the sidebar's own, which is already the order they were asked for in.
    if (isSalesManager) {
      return SALES_MANAGER_HREFS.includes(item.href);
    }
    // Ahead of the focused views below, each of which would otherwise drop it.
    if (item.worksFeature) {
      return WORKS_ROLES.includes(currentUser?.role);
    }
    if (isDocOnly) {
      // The documentation manager also oversees KSEB feasibility and Liasoning
      // & Service, as an admin does. The server already lets them in — the role
      // carries the general-manager flag — so only the sidebar needed telling.
      // Documentation staff keep the focused view.
      if (currentUser?.role === "documentation_manager"
          && (item.feasibilityFeature || item.liasoningFeature)) {
        return true;
      }
      return !!item.docFeature || !!item.docStage2Feature || !!item.warrantyFeature;
    }
    if (isLiasoningOnly) {
      return !!item.liasoningFeature;
    }
    if (isLeadsDeskOnly) {
      return !!item.leadsDeskFeature;
    }
    if (isAccountsOnly) {
      return !!item.accountsFeature || !!item.completedProjectsFeature || !!item.paymentBucketFeature;
    }
    if (isPurchaseOnly) {
      // Purchase staff see their own module plus a read-only Accounts view under it.
      return !!item.purchaseFeature || !!item.purchaseAccountsView;
    }
    if (isPmOnly) {
      return !!item.pmFeature;
    }
    if (item.purchaseAccountsView) {
      return false;  // purchase-staff-only duplicate; everyone else uses the real Accounts item
    }
    if (item.docFeature) {
      return false;  // the work queue is for the documentation team only
    }
    if (item.docStage2Feature) {
      // Documentation Stage 2 — the documentation team (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.warrantyFeature) {
      // Warranty — the documentation team (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.liasoningFeature) {
      // Liasoning & Service — the liasoning officer (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.accountsFeature) {
      // Accounts queue — accounts staff (above) plus admins / general managers who oversee them.
      return seesAllModules;
    }
    if (item.completedProjectsFeature) {
      // Completed-projects (RF) queue — accounts staff (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.paymentBucketFeature) {
      // Partially / Fully paid buckets — accounts staff (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.purchaseFeature) {
      // Purchase & logistics queue — purchase staff (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.pmFeature) {
      // Project / Service / Team Stats — project manager (above) plus admins / general managers.
      return seesAllModules;
    }
    if (item.companyPerformance) {
      return COMPANY_PERFORMANCE_ROLES.includes(currentUser?.role) || isSpectator;
    }
    if (item.closedDealsFeature) {
      // The sales side of the house — whoever wins the business or manages the
      // people who do. Mirrors leads.access.CLOSED_DEALS_ROLES; what they then
      // *see* inside is scoped by the server, so a BDE gets their own deals.
      return CLOSED_DEALS_ROLES.includes(currentUser?.role) || isSpectator;
    }
    if (item.docTracker) {
      return true;   // read-only documentation tracker — everyone except the doc team
    }
    if (item.rewardsFeature) {
      // The sales team plays; admins and super admins run it; the sales manager
      // watches it. Mirrors the server's rule in rewards/views.py.
      return ["bde", "tele_caller", "admin", "superadmin", "sales_manager"].includes(currentUser?.role);
    }
    if (item.feasibilityFeature) {
      // BDE's KSEB feasibility task list — BDEs plus their managers / admins.
      return currentUser?.role === "bde" || seesAllModules || currentUser?.is_manager;
    }
    if (item.strictAdminOnly) {
      return currentUser?.is_staff || isSpectator;
    }
    // Narrower than strictAdminOnly on purpose: that one lets the spectator
    // watch, and a record of who changed what — roles and money included — is
    // not a watching brief. Matches AdminOnly on the server exactly; if either
    // moves, move both or the sidebar offers a page that answers 403.
    if (item.adminAndSuperOnly) {
      return ["admin", "superadmin"].includes(currentUser?.role);
    }
    if (item.adminOnly) {
      return seesAllModules;
    }
    if (item.managerFeature) {
      return seesAllModules || currentUser?.is_manager;
    }
    if (item.managerOnly) {
      return currentUser?.is_manager && !currentUser?.is_staff && !currentUser?.is_general_manager;
    }
    if (item.hideForManager) {
      // Hidden for branch managers and admins (they use Team/Manager views instead),
      // and for anyone who has Company Performance: the top of the house answers
      // for the whole company's numbers, not for a personal target of their own.
      if (COMPANY_PERFORMANCE_ROLES.includes(currentUser?.role)) return false;
      return !((currentUser?.is_manager && !currentUser?.is_general_manager) || currentUser?.is_staff);
    }
    if (item.agentOnly) {
      // Show AI Meeting only for non-staff, non-manager, non-GM agents. A
      // spectator has none of those flags but is not an agent either — the
      // meeting is something you hold, not something you watch.
      return !seesAllModules && !currentUser?.is_manager;
    }
    return true;
  });

  // A sidebar cut down to one desk, a custom user type or the wholesale side
  // leads with that person's own modules; Tasks and Referral Rewards, which
  // everyone has, follow them rather than pushing them down the list.
  const narrowSidebar = onCustomRole || bizMode === "b2b" || isDocOnly || isAccountsOnly
    || isPurchaseOnly || isPmOnly || isLiasoningOnly || isLeadsDeskOnly;
  const navItems = narrowSidebar
    ? [...visibleItems.filter(i => !i.everyoneFeature), ...visibleItems.filter(i => i.everyoneFeature)]
    : visibleItems;

  // ── Mobile tab bar ──
  // Built from the already-filtered sidebar list, in TAB_BAR_HREFS order, so a
  // role that cannot see a module never gets a tab for it. Nothing is added
  // that the sidebar does not also show.
  const tabItems = TAB_BAR_HREFS
    .map(href => navItems.find(i => i.href === href && !i.inventoryGroup))
    .filter(Boolean);

  // Match on whole path segments so a sibling route like /documentation-stage2
  // doesn't also light up /documentation (which is only a string prefix).
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href || pathname === `/` : (pathname === href || pathname.startsWith(href + "/"));

  // ── Inventory module (grouped, collapsible) ──
  // The retail CRM's Inventory module — the original sales-document set.
  // Suppliers, Customers and Purchases are the wholesale side's business and
  // are listed under B2B; the retail group is the selling path — a package, the
  // quotation for it, and the dispatch that follows. Their pages and endpoints
  // stay where they are: the same supplier list is what B2B reads, so closing
  // it here would shut a module that is still in use over there.
  const b2cInventoryItems = [
    { href: `/inventory-dashboard`, label: "Dashboard",   Icon: Nav.Dashboard },
    // Retail sells packages, not loose parts, so this slot is the bundle: the
    // product catalogue behind it still exists and still prices the proforma.
    { href: `/projects`,        label: "Project",         Icon: Nav.Products },
    { href: `/quotations`,      label: "Quotation",       Icon: Nav.Quote },
    // Where a quotation goes once the customer's money arrives. Its own module
    // rather than a filter, because an order is a different thing from an offer
    // and nobody should have to remember to switch a dropdown to find one.
    { href: `/converted-orders`, label: "Converted Orders", Icon: Nav.StockOut },
  ].filter(i => !projectsOnly || i.href === `/projects`);

  // The wholesale side's Inventory module is the stock register — that is the
  // whole of B2B, so it keeps its own sub-modules.
  // Each entry names the module it serves; the sidebar then shows only what the
  // server's access matrix admits for this role (`b2b_access` on /users/me/).
  const b2bInventoryItems = [
    { href: `/inventory`,            label: "Dashboard",          Icon: Nav.Dashboard, exact: true, mod: "dashboard" },
    { href: `/inventory/items`,      label: "Item Master",        Icon: Nav.Products, mod: "items" },
    { href: `/inventory/suppliers`,  label: "Suppliers",          Icon: Nav.Vendor, mod: "suppliers" },
    { href: `/inventory/customers`,  label: "Customers",          Icon: Nav.Team, mod: "customers" },
    { href: `/inventory/quotes`,     label: "Proforma Invoice",   Icon: Nav.Quote, mod: "proforma" },
    { href: `/inventory/dispatch`,   label: "Sales / Dispatches",  Icon: Nav.StockOut, mod: "dispatch" },
    // Reads the same module as dispatches: it is those deliveries, seen by what
    // has been paid against them.
    { href: `/inventory/payments`,   label: "Payments",            Icon: Nav.Billing, mod: "dispatch" },
    { href: `/inventory/purchase-orders`, label: "Purchases",     Icon: Nav.StockIn, mod: "purchases" },
  ].filter(i => {
    // Until `me` has answered, show the group rather than flashing it in.
    const access = currentUser?.b2b_access;
    return !access || !!access[i.mod];
  });

  const inventoryItems = bizMode === "b2b" ? b2bInventoryItems : b2cInventoryItems;
  const inventoryActive = inventoryItems.some(i => pathname.startsWith(i.href));
  const inventoryExpanded = inventoryOpen || inventoryActive;

  // What the mobile top bar calls the page. Longest matching href wins, so
  // /inventory/items beats /inventory; a detail route keeps its module's name.
  const pageTitle = (() => {
    if (pathname === "/") return "Dashboard";
    const match = [...navItems.filter(i => i.href), ...inventoryItems]
      .filter(i => pathname === i.href || pathname.startsWith(i.href + "/"))
      .sort((a, b) => b.href.length - a.href.length)[0];
    return match?.label || subscription?.name || domain;
  })();


  const isLoginPage = pathname.endsWith("/login");
  if (isLoginPage) {
    return (
      <div className="min-h-screen bg-[#f5f7fb]" style={{ fontFamily: "'Inter', sans-serif" }}>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f5f7fb]" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Mobile overlay. z-45: above the bottom tab bar (z-40), so the drawer's
          scrim covers that too, and below the drawer itself (z-50). */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[45] lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}

      {/* ── Sidebar ──
          On a phone this is the hamburger drawer and holds every module that is
          not one of the four tabs at the bottom; from `lg` up it is the
          permanent sidebar it has always been. */}
      <aside
        id="app-drawer"
        aria-label="All modules"
        aria-hidden={!sidebarOpen ? undefined : false}
        className={`accent-transition w-[82vw] max-w-[272px] lg:w-60 lg:max-w-none bg-[#0f1629] flex flex-col fixed inset-y-0 left-0 z-50 shadow-2xl shadow-black/40 lg:shadow-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {/* The square Energyfox mark reads cleanly on the dark sidebar; a wide
                lockup would either crop or shrink to a sliver here, so the mark is
                always used and the workspace name sits beside it as text. */}
            <img src="/energyfox-mark.png" alt="Energyfox" className="w-9 h-9 object-contain flex-shrink-0" />
            <div className="overflow-hidden">
              <div className="text-white font-semibold text-sm capitalize truncate leading-tight">{subscription?.name || domain}</div>
              <div className="text-[10px] text-slate-500 leading-tight">Workspace</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-500 hover:text-white p-1 transition-colors">
            <Nav.Close />
          </button>
        </div>

        {/* B2C / B2B switch — super admin and COO only; everyone else is B2C. */}
        {canSwitchBiz && (
          <div className="px-4 pt-3 flex-shrink-0">
            <div className="flex p-0.5 bg-white/[0.06] rounded-xl" role="group" aria-label="Business mode">
              {(["b2c", "b2b"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => switchMode(mode)}
                  aria-pressed={bizMode === mode}
                  title={mode === "b2c" ? "Retail CRM — the full pipeline" : "Wholesale — stock register only"}
                  className={`flex-1 py-1.5 rounded-[10px] text-[11px] font-bold uppercase tracking-wider transition-all duration-200 ${
                    bizMode === mode
                      ? "bg-accent text-white shadow-lg shadow-accent"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {mode.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Nav items */}
        <nav className="drawer-scroll flex-1 py-3 px-2.5 space-y-0.5 overflow-y-auto">
          {navItems.map(item => {
            if (item.inventoryGroup) {
              if (!canSeeInventory) return null;
              return (
                <div key="inventory-group" className="pt-1">
                  <button
                    onClick={() => setInventoryOpen(o => !o)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group ${
                      inventoryActive && !inventoryExpanded
                        ? "bg-accent-soft text-white"
                        : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
                    }`}
                  >
                    <span className={`flex-shrink-0 transition-colors ${inventoryActive ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300"}`}>
                      <Nav.Inventory />
                    </span>
                    <span className="truncate">Inventory</span>
                    <span className={`ml-auto flex-shrink-0 text-slate-500 transition-transform duration-200 ${inventoryExpanded ? "rotate-180" : ""}`}>
                      <Nav.Caret />
                    </span>
                  </button>
                  {inventoryExpanded && (
                    <div className="mt-0.5 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                      {inventoryItems.map(sub => {
                        const subActive = (sub as any).exact
                          ? pathname === sub.href
                          : pathname === sub.href || pathname.startsWith(sub.href + "/");
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-200 group ${
                              subActive
                                ? "bg-accent text-white shadow-lg shadow-accent"
                                : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200 hover:translate-x-0.5"
                            }`}
                          >
                            <span className={`flex-shrink-0 transition-colors ${subActive ? "text-white" : "text-slate-500 group-hover:text-slate-300"}`}>
                              <sub.Icon />
                            </span>
                            <span className="truncate">{sub.label}</span>
                            {subActive && <span className="ml-auto w-1.5 h-1.5 bg-white/60 rounded-full flex-shrink-0 animate-pulse" />}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            // The Accounts item must not light up on its nested sub-module routes
            // (Completed Projects / Partially Paid / Fully Paid have their own items).
            const isAccountsSubRoute = pathname.startsWith("/accounts/completed")
              || pathname.startsWith("/accounts/partially-paid")
              || pathname.startsWith("/accounts/fully-paid");
            const active = item.href === "/accounts" && isAccountsSubRoute
              ? false
              : isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group ${
                  active
                    ? "bg-accent text-white shadow-lg shadow-accent"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200 hover:translate-x-0.5"
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)' }}
              >
                <span className={`flex-shrink-0 transition-colors duration-200 ${active ? "text-white" : "text-slate-500 group-hover:text-slate-300"}`}>
                  <item.Icon />
                </span>
                <span className="truncate">{item.label}</span>
                {/* Items in this module still waiting on the user. */}
                {(() => {
                  const n = moduleCounts[item.href.replace(/^\//, "")] || 0;
                  if (!n) return active ? <span className="ml-auto w-1.5 h-1.5 bg-white/60 rounded-full flex-shrink-0 animate-pulse" /> : null;
                  return (
                    <span title={`${n} waiting`}
                      className={`ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${active ? "bg-white/25 text-white" : "bg-rose-500 text-white"}`}>
                      {n > 99 ? "99+" : n}
                    </span>
                  );
                })()}
              </Link>
            );
          })}
        </nav>

        {/* Notification Bell */}
        <div className="px-3 py-2 border-t border-white/5 flex-shrink-0">
          <button
            onClick={() => setShowNotifDropdown(v => !v)}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-slate-400 hover:bg-white/5 hover:text-white transition-colors text-sm font-medium"
          >
            <span className="flex items-center gap-3">
              <Nav.Bell />
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* User section */}
        <div className="p-3 border-t border-white/5 flex-shrink-0">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors group">
            <Link href={`/team?edit=me`} className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar name={userName} url={currentUser?.avatar_url} size={32} ring="ring-2 ring-white/10" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-200 truncate capitalize leading-tight">{userName}</div>
                <div className="text-[10px] text-slate-500 leading-tight">
                  {isSpectator ? "View only — nothing here can be changed" : "Edit Profile"}
                </div>
              </div>
            </Link>
            <button
              onClick={toggleNight}
              aria-pressed={night}
              className="text-slate-500 hover:text-amber-300 p-1 transition-colors flex-shrink-0"
              title={night ? "Switch to day mode" : "Switch to night mode"}
            >
              {night ? <Nav.Sun /> : <Nav.Moon />}
            </button>
            <button
              onClick={() => setConfirmLogout(true)}
              className="text-slate-600 hover:text-red-400 p-1 transition-colors flex-shrink-0"
              title="Sign out"
            >
              <Nav.Logout />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      {/* min-w-0: a flex item defaults to min-width:auto and so refuses to
          shrink below its content. Without it a wide toolbar or table pushes
          main past the viewport and the whole page scrolls sideways, taking
          the sidebar and header with it. */}
      <main className="flex-1 min-w-0 lg:ml-60 flex flex-col min-h-screen">
        {/* Mobile topbar — hamburger (everything else), the page's own name, and
            the two controls that belong at the top of an app: alerts and you. */}
        <header
          className="lg:hidden bg-white border-b border-slate-200/60 px-2 flex items-center gap-1 sticky top-0 z-30 flex-shrink-0"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)", height: "calc(56px + env(safe-area-inset-top, 0px))" }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-controls="app-drawer"
            aria-expanded={sidebarOpen}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-100 active:bg-slate-200 text-slate-600 transition-colors flex-shrink-0"
          >
            <Nav.Menu />
          </button>

          <div className="flex items-center gap-2 min-w-0 flex-1">
            <img src="/energyfox-mark.png" alt="" className="w-7 h-7 object-contain flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[15px] font-bold text-slate-900 leading-tight truncate">{pageTitle}</div>
              <div className="text-[10px] text-slate-400 leading-tight capitalize truncate">{subscription?.name || domain}</div>
            </div>
          </div>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button onClick={toggleNight} aria-pressed={night}
              className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              title={night ? "Switch to day mode" : "Switch to night mode"}>
              {night ? <Nav.Sun /> : <Nav.Moon />}
            </button>
            <button
              onClick={() => setShowNotifDropdown(v => !v)}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
              className="relative w-10 h-10 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <Nav.Bell />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            <Link href={`/team?edit=me`} className="ml-0.5 flex-shrink-0" aria-label="Your profile">
              <Avatar name={userName} url={currentUser?.avatar_url} size={32} />
            </Link>
          </div>
        </header>

        {/* pb-tabbar: the bottom tab bar is fixed, so the page keeps its own
            height clear of it (and of the home indicator below it). */}
        <div key={pathname} className="flex-1 page-enter pb-tabbar">{children}</div>

        {/* ── Notification Toasts ── */}
        <div className="toast-container">
          {toasts.map(t => (
            <div key={t.id} className="toast toast-dark">
              <div className="toast-icon bg-violet-500/20">
                <span className="text-violet-400"><Nav.Bell /></span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold leading-tight">{t.message}</p>
                {t.href ? (
                  <Link href={t.href} onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
                    className="text-[11px] text-indigo-300 hover:text-indigo-200 mt-0.5 inline-block">
                    Open module →
                  </Link>
                ) : (
                  <p className="text-[11px] text-slate-400 mt-0.5">Just now</p>
                )}
              </div>
              <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} className="text-slate-500 hover:text-white transition-colors flex-shrink-0 p-1">
                <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
        </div>


      </main>

      {/* ── Mobile bottom tab bar ──
          The four modules the sales floor lives in. Everything else is one tap
          away in the drawer; these four are always one tap away, full stop. */}
      {tabItems.length > 0 && (
        <nav className="tabbar lg:hidden" aria-label="Primary">
          {tabItems.map((item: any) => {
            const active = isActive(item.href, item.exact);
            const n = moduleCounts[item.href.replace(/^\//, "")] || 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`tabbar-item ${active ? "active" : ""}`}
              >
                <span className="tabbar-icon"><item.Icon /></span>
                <span className="tabbar-label">{item.label}</span>
                {n > 0 && <span className="tabbar-badge">{n > 99 ? "99+" : n}</span>}
              </Link>
            );
          })}
        </nav>
      )}

      {/* ── Notification Dropdown ── */}
      {showNotifDropdown && (
        <div className="fixed inset-0 z-[60]" onClick={() => setShowNotifDropdown(false)}>
          {/* Anchored to the sidebar's bell on a desktop; on a phone the bell is
              in the top bar, so it drops from there and spans the screen. */}
          <div
            className="notif-dropdown absolute inset-x-3 top-[calc(60px+env(safe-area-inset-top,0px))] max-h-[70vh] lg:inset-x-auto lg:top-auto lg:left-60 lg:bottom-20 lg:w-[340px] lg:max-h-[440px] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="notif-dropdown-header">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="w-5 h-5 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-all">
                  Mark all read
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="py-14 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 mb-3 border border-slate-100">
                    <Nav.Bell />
                  </div>
                  <p className="text-xs font-semibold text-slate-400">No notifications yet</p>
                  <p className="text-[10px] text-slate-300 mt-0.5">You&apos;re all caught up!</p>
                </div>
              ) : (
                <div>
                  {notifications.map((n: any) => {
                    const typeColors: Record<string, string> = {
                      daily_target: 'bg-indigo-50 text-indigo-600',
                      monthly_target: 'bg-emerald-50 text-emerald-600',
                      meeting: 'bg-blue-50 text-blue-600',
                      achievement: 'bg-amber-50 text-amber-600',
                      general: 'bg-slate-50 text-slate-600',
                      task_due: 'bg-amber-50 text-amber-600',
                      task_overdue: 'bg-rose-50 text-rose-600',
                    };
                    const typeIcons: Record<string, string> = {
                      daily_target: '📋', monthly_target: '📊',
                      meeting: '📅', achievement: '🏆', general: '💬',
                      task_due: '⏰', task_overdue: '⚠️',
                    };
                    // A task reminder opens the task it is about.
                    const taskId = n.extra_data?.task_id;
                    const openTask = taskId ? () => { setShowNotifDropdown(false); router.push(`/tasks?task=${taskId}`); } : undefined;
                    return (
                      <div key={n.id} className={`notif-item ${!n.is_read ? 'unread' : ''} ${openTask ? 'cursor-pointer' : ''}`}
                        onClick={openTask} role={openTask ? "button" : undefined} tabIndex={openTask ? 0 : undefined}
                        onKeyDown={openTask ? (e => { if (e.key === "Enter") openTask(); }) : undefined}>
                        <span className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0 ${typeColors[n.notification_type] || typeColors.general}`}>
                          {typeIcons[n.notification_type] || '💬'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-semibold text-slate-800 leading-snug">{n.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                            {new Date(n.created_at).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        {!n.is_read && <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0 ring-2 ring-indigo-100" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sign out — confirmed, so a stray click doesn't end the session. */}
      {confirmLogout && (
        <div className="popup-overlay">
          <div className="popup-backdrop" />
          <div className="popup-card max-w-sm w-full p-6 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900">Sign out?</h3>
            <p className="text-sm text-slate-500 mt-1.5">
              You&apos;ll be signed out of <b className="text-slate-700">{userName}</b> and returned to the login page.
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmLogout(false)} autoFocus
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">
                No
              </button>
              <button onClick={doLogout}
                className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 transition-all shadow-sm">
                Yes, sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Popup Alert Modal */}
      {/* New work assigned to this user by name — same treatment as the AI
          Manager popups so it can't be missed. */}
      {feasibilityDue && (
        <div className="popup-overlay">
          {/* No click-through dismiss: this has to be acknowledged. */}
          <div className="popup-backdrop" />
          <div className="popup-card max-w-lg">
            <div className="h-40 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 w-full flex items-center justify-center text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-bl-full" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-tr-full" />
              <svg width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="relative">
                <path d="M12 9v4" /><path d="M12 17h.01" />
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              </svg>
            </div>
            <div className="px-10 pb-10 pt-8 text-center flex flex-col items-center">
              <h2 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">
                KSEB feasibility pending
              </h2>
              <p className="text-slate-500 text-base mb-5 leading-relaxed">
                <b className="text-slate-700">{feasibilityDue.count}</b>{" "}
                {feasibilityDue.count === 1 ? "customer is" : "customers are"} waiting on their
                feasibility. It is due within 2 days of the PO date.
              </p>
              <ul className="w-full max-w-sm mb-8 text-left space-y-1.5 max-h-40 overflow-y-auto">
                {feasibilityDue.items.slice(0, 6).map((it: any) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-700 truncate">{it.name || `Lead #${it.id}`}</span>
                    <span className={`text-xs font-bold whitespace-nowrap ${it.overdue ? "text-rose-600" : "text-slate-400"}`}>
                      {it.overdue ? "Overdue" : it.due_date ? `Due ${it.due_date}` : "Pending"}
                    </span>
                  </li>
                ))}
                {feasibilityDue.items.length > 6 && (
                  <li className="text-xs text-slate-400 pt-1">
                    +{feasibilityDue.items.length - 6} more
                  </li>
                )}
              </ul>
              <div className="flex gap-3 w-full max-w-sm">
                <button onClick={dismissFeasibility}
                  className="flex-1 py-3.5 bg-slate-100 text-slate-600 text-base font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98]">
                  Later
                </button>
                <button onClick={() => { dismissFeasibility(); router.push(`/feasibility`); }}
                  className="flex-1 py-3.5 bg-gradient-to-br from-amber-500 to-orange-600 text-white text-base font-black rounded-2xl hover:from-amber-600 hover:to-orange-700 transition-all shadow-lg shadow-amber-200 hover:-translate-y-0.5 active:translate-y-0">
                  Open
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {assignAlert && (
        <div className="popup-overlay">
          {/* No click-through dismiss: this has to be acknowledged. */}
          <div className="popup-backdrop" />
          <div className="popup-card max-w-lg">
            <div className="h-40 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 w-full flex items-center justify-center text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-bl-full" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-tr-full" />
              <div className="relative scale-[2.2]"><Nav.Quote /></div>
            </div>
            <div className="px-10 pb-10 pt-8 text-center flex flex-col items-center">
              {/* A missed deadline is not new work arriving — it is work that has
                  been taken away from the team, so it gets its own words. */}
              {assignAlert.key === "project-overdue" ? (
                <>
                  <h2 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">Deadline missed</h2>
                  <p className="text-slate-500 text-base mb-8 leading-relaxed">
                    <b className="text-slate-700">{assignAlert.added}</b>{" "}
                    {assignAlert.added === 1 ? "project has" : "projects have"} passed the 20-day
                    installation deadline and moved to{" "}
                    <b className="text-slate-700">Overdue Projects</b>. A super admin has to release
                    {assignAlert.added === 1 ? " it" : " them"} before the work can continue.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">
                    {assignAlert.mine ? "New work assigned to you" : "New work in your queue"}
                  </h2>
                  <p className="text-slate-500 text-base mb-8 leading-relaxed">
                    <b className="text-slate-700">{assignAlert.added}</b> new{" "}
                    {(MODULE_NOUNS[assignAlert.key] || ["customer", "customers"])[assignAlert.added === 1 ? 0 : 1]}
                    {assignAlert.mine ? " assigned to you in " : " waiting in "}
                    <b className="text-slate-700">{MODULE_LABELS[assignAlert.key] || assignAlert.key}</b>.
                  </p>
                </>
              )}
              <div className="flex gap-3 w-full max-w-sm">
                <button onClick={() => setAssignAlert(null)}
                  className="flex-1 py-3.5 bg-slate-100 text-slate-600 text-base font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98]">
                  Later
                </button>
                <button onClick={() => { const k = assignAlert.key; setAssignAlert(null); router.push(`/${k}`); }}
                  className="flex-1 py-3.5 bg-gradient-to-br from-amber-500 to-orange-600 text-white text-base font-black rounded-2xl hover:from-amber-600 hover:to-orange-700 transition-all shadow-lg shadow-amber-200 hover:-translate-y-0.5 active:translate-y-0">
                  Open
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activePopup && (
        <div className="popup-overlay">
          {/* Backdrop with animation — no dismiss on it, the button acknowledges */}
          <div className="popup-backdrop" />
          
          {/* Modal Box */}
          <div className="popup-card max-w-2xl">
            {/* Header Gradient Container */}
            <div className={`h-44 ${activePopup.notification_type === 'monthly_target' ? 'bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-600' : activePopup.notification_type === 'daily_target' ? 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600' : activePopup.notification_type === 'task_due' ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600' : 'bg-gradient-to-br from-rose-500 via-red-500 to-orange-500'} w-full flex items-center justify-center text-white relative overflow-hidden`}>
              {/* Decorative shapes */}
               <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-bl-full" />
               <div className="absolute bottom-0 left-0 w-28 h-28 bg-black/10 rounded-tr-full" />
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
               
               <div className="transform scale-[2.5] drop-shadow-xl z-10">
                 {activePopup.notification_type === 'monthly_target' ? (
                    <Nav.MyPerformance />
                 ) : activePopup.notification_type === 'daily_target' ? (
                    <Nav.Leads />
                 ) : activePopup.notification_type === 'task_due' || activePopup.notification_type === 'task_overdue' ? (
                    <Nav.Tasks />
                 ) : (
                    <Nav.Alert />
                 )}
               </div>
            </div>
            
            <div className="px-10 pb-10 pt-8 text-center flex flex-col items-center">
              <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight leading-tight">{activePopup.title}</h2>
              <p className="text-slate-500 text-base mb-8 max-w-lg leading-relaxed">{activePopup.message}</p>
              
              {/* Optional Progress Graphics */}
              {activePopup.extra_data && activePopup.extra_data.leads_pct !== undefined && (
                 <div className="flex justify-center mb-10 mt-2">
                   <div className="relative flex items-center justify-center w-40 h-40 rounded-full bg-slate-50 shadow-inner [box-shadow:inset_0px_0px_20px_rgba(0,0,0,0.05)]">
                      <svg className="w-full h-full transform -rotate-90">
                         <circle cx="50%" cy="50%" r="42%" className="stroke-slate-200 fill-none" strokeWidth="10"/>
                         <circle cx="50%" cy="50%" r="42%" className={`fill-none transition-all duration-1000 ease-out ${activePopup.extra_data.leads_pct >= 100 ? 'stroke-emerald-500' : 'stroke-violet-500'}`} strokeWidth="12" strokeDasharray="264" strokeDashoffset={264 - (264 * Math.min(activePopup.extra_data.leads_pct, 100)) / 100} strokeLinecap="round" style={{ filter: 'drop-shadow(0px 4px 6px rgba(139, 92, 246, 0.3))' }}/>
                      </svg>
                      <span className={`absolute text-4xl font-black ${activePopup.extra_data.leads_pct >= 100 ? 'text-emerald-500' : 'text-slate-800'}`}>
                        {activePopup.extra_data.leads_pct}%
                      </span>
                   </div>
                 </div>
              )}

              {/* A task reminder: put it off, or go straight to the task. */}
              {activePopup.extra_data?.task_id ? (
                <div className="flex gap-3 w-full max-w-sm">
                  <button
                    onClick={dismissPopup}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 text-base font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98]"
                  >
                    Later
                  </button>
                  <button
                    onClick={() => { const id = activePopup.extra_data.task_id; dismissPopup(); router.push(`/tasks?task=${id}`); }}
                    className="flex-1 py-4 bg-slate-900 text-white text-base font-black rounded-2xl hover:bg-slate-800 transition-all hover:-translate-y-0.5 active:translate-y-0"
                  >
                    Open task
                  </button>
                </div>
              ) : activePopup.notification_type === 'meeting' ? (
                <div className="flex gap-3 w-full max-w-sm">
                  <button
                    onClick={dismissPopup}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 text-base font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98]"
                  >
                    Later
                  </button>
                  <button
                    onClick={() => { dismissPopup(); router.push(`/ai-meeting`); }}
                    className="flex-1 py-4 bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-base font-black rounded-2xl hover:from-violet-700 hover:to-indigo-700 transition-all shadow-lg shadow-violet-200 flex items-center justify-center gap-2 hover:-translate-y-0.5 active:translate-y-0"
                  >
                    🎙️ Join Meeting
                  </button>
                </div>
              ) : (
                <button onClick={dismissPopup} className="w-full max-w-sm py-4 bg-slate-900 text-white text-lg font-black rounded-2xl hover:bg-slate-800 hover:-translate-y-1 hover:shadow-2xl hover:shadow-slate-900/20 active:translate-y-0 active:scale-[0.98] transition-all duration-200">
                  Got it, Let&apos;s Go!
                </button>
              )}
            </div>
          </div>
        </div>
      )}


    </div>
  );
}
