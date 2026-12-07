import {
  BookOpen,
  BookText,
  CalendarClock,
  CreditCard,
  FileText,
  Funnel,
  GraduationCap,
  Handshake,
  Laptop,
  Layers,
  LayoutDashboard,
  Mail,
  PhoneCall,
  PiggyBank,
  Settings,
  ShieldCheck,
  Timer,
  TrendingUp,
  UserRound,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import type { Capability } from "@/context/role";

export interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  /** When set, the item is hidden unless the user has this capability (or all of a list). */
  cap?: Capability | Capability[];
  staffOnly?: boolean;
  /** Pages under this link that have a link of their own, so this one is not shown as open there. */
  except?: string[];
  /** Press G then this key to open the page. */
  goKey?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Grouped like Orbit: a small group label, then its links. */
export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ to: "/", goKey: "d", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Sales",
    items: [
      { to: "/leads", goKey: "l", label: "Leads", icon: UserRound, cap: "leads.view" },
      { to: "/ledger", goKey: "k", label: "Ledger", icon: BookText, cap: "leads.view" },
      { to: "/follow-ups", goKey: "f", label: "Follow-ups", icon: CalendarClock, cap: "followups.view" },
      { to: "/online-counseling", goKey: "o", label: "Online counseling", icon: Video, cap: "leads.view" },
      { to: "/calls", goKey: "c", label: "Calls", icon: PhoneCall, cap: "calls.view" },
    ],
  },
  {
    label: "Students",
    items: [
      { to: "/enrollments", goKey: "e", label: "Enrollments", icon: GraduationCap, cap: "enrollment.view" },
      { to: "/students", goKey: "s", label: "Students", icon: GraduationCap, cap: "students.view" },
      { to: "/batches", goKey: "b", label: "Batches", icon: Layers },
      { to: "/teams", goKey: "t", label: "Teams licences", icon: Laptop, cap: "teams.view" },
    ],
  },
  {
    label: "Money",
    items: [
      { to: "/payments", goKey: "p", label: "Payments", icon: CreditCard, cap: ["payment.record", "payment.view"] },
      { to: "/invoices", goKey: "i", label: "Invoices", icon: FileText, cap: ["payment.record", "invoices.view"] },
      { to: "/dues", goKey: "u", label: "Dues", icon: Wallet, cap: "reports.view" },
      { to: "/batch-profit", goKey: "x", label: "Batch profit", icon: PiggyBank, cap: "reports.view" },
    ],
  },
  {
    label: "Reports",
    items: [
      { to: "/reports", goKey: "r", label: "Reports", icon: TrendingUp, cap: ["reports.view", "leads.view"] },
      { to: "/counselor-report", goKey: "a", label: "Counselor report", icon: Handshake, cap: ["enrollment.view", "enrollment.manage"] },
      { to: "/enquiries", goKey: "q", label: "Enquiries", icon: Funnel, cap: ["reports.view", "leads.view"] },
      { to: "/call-minutes", goKey: "m", label: "Call minutes", icon: Timer, cap: "minutes.view" },
    ],
  },
  {
    label: "Setup",
    items: [
      { to: "/courses", goKey: "h", label: "Courses", icon: BookOpen, cap: "courses.view" },
      { to: "/email-templates", goKey: "y", label: "Email templates", icon: Mail, cap: "email.templates.view" },
      { to: "/users", goKey: "w", label: "Users", icon: Users, cap: "users.manage" },
      { to: "/roles", goKey: "z", label: "Roles & permissions", icon: ShieldCheck, cap: "users.manage", staffOnly: true },
      { to: "/settings", goKey: ",", label: "Settings", icon: Settings, cap: "settings.view", staffOnly: true },
    ],
  },
];
