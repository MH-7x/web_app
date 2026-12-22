import { CalendarDays, FileSignature, FileText, KeyRound, LayoutDashboard, Link2, Megaphone, MessageCircle, Search, Settings, Share2, TrendingUp, Users, Wand2, type LucideIcon } from "lucide-react"

/** The one list of places in the app. The sidebar, phone menu, bottom bar, search and page titles all read it. */

export type NavPage = { href: string; label: string; icon: LucideIcon }
/** `page: false` marks a heading that only groups its children; its link goes to the first of them. */
export type NavEntry = NavPage & { page?: boolean; children?: NavPage[] }

export const MAIN_NAV: NavEntry[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  {
    href: "/content",
    label: "Content",
    icon: FileText,
    children: [
      { href: "/gbp-posts", label: "GBP Posts", icon: CalendarDays },
      { href: "/social", label: "Social Calendar", icon: Share2 },
      { href: "/humanizer", label: "Humanizer", icon: Wand2 },
    ],
  },
  { href: "/ads", label: "Facebook Ads", icon: Megaphone },
  {
    href: "/seo",
    label: "SEO",
    icon: TrendingUp,
    page: false,
    children: [
      { href: "/seo", label: "Audit", icon: Search },
      { href: "/keywords", label: "Keywords", icon: KeyRound },
      { href: "/citations", label: "Citations", icon: Link2 },
    ],
  },
  { href: "/reviews", label: "Reviews", icon: MessageCircle },
  { href: "/proposals", label: "Proposals", icon: FileSignature },
]

export const OTHER_NAV: NavEntry[] = [{ href: "/settings", label: "Settings", icon: Settings }]

/** Every page once, for search and the phone menu. */
export const ALL_PAGES: NavPage[] = [...MAIN_NAV, ...OTHER_NAV].flatMap((e) => [
  ...(e.page === false ? [] : [{ href: e.href, label: e.label, icon: e.icon }]),
  ...(e.children ?? []).map((c) => (e.page === false ? { ...c, label: `${e.label} ${c.label}` } : c)),
])

export const isActivePath = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`))

const HEADINGS: [prefix: string, title: string, subtitle: string][] = [
  ["/clients", "Clients", "Manage your clients"],
  ["/content", "Content", "Write and refine client content"],
  ["/gbp-posts", "GBP Posts", "Plan Google Business Profile posts"],
  ["/social", "Social Calendar", "Plan and manage social media content"],
  ["/humanizer", "Humanizer", "Make drafts read naturally"],
  ["/ads", "Facebook Ads", "Draft ad copy for your clients"],
  ["/seo", "SEO Audit", "Check how client websites are doing"],
  ["/keywords", "Keywords", "Research and organise keywords"],
  ["/citations", "Citations", "Keep business listings consistent"],
  ["/reviews", "Reviews", "Monitor and reply to client reviews"],
  ["/proposals", "Proposals", "Prepare and track proposals"],
  ["/settings", "Settings", "Manage your workspace"],
  ["/activity", "Activity", "Everything made recently"],
]

export function headingFor(pathname: string) {
  const hit = HEADINGS.find(([prefix]) => isActivePath(pathname, prefix))
  return hit ? { title: hit[1], subtitle: hit[2] } : { title: "Dashboard", subtitle: "Here's your marketing overview" }
}

/** Pages that work on the client picked in the header, so a phone shows the picker there too. */
export const CLIENT_SCOPED = ["/content", "/gbp-posts", "/social", "/humanizer", "/ads", "/seo", "/keywords", "/citations", "/reviews"]
