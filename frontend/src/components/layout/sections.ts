import {
  FolderClosed,
  LayoutDashboard,
  Library,
  Search,
  Settings,
  Sparkles,
  Waypoints,
} from "lucide-react";

/** The one list of app sections, shared by the navigation and the page headers. */
export const sections = {
  dashboard: { href: "/dashboard", icon: LayoutDashboard },
  library: { href: "/library", icon: Library },
  collections: { href: "/collections", icon: FolderClosed },
  search: { href: "/search", icon: Search },
  graph: { href: "/graph", icon: Waypoints },
  assistant: { href: "/assistant", icon: Sparkles },
  settings: { href: "/settings", icon: Settings },
} as const;

export type Section = keyof typeof sections;
