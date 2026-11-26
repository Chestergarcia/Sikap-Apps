"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Activity,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Download,
  BarChart3,
  FileImage,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BrandWordmark } from "@/components/brand-wordmark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AdminGate } from "@/components/admin/admin-gate";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

type ReviewStatus = "pending" | "approved" | "changes";
type ReviewFilter = "All sample posts" | "Needs review" | "Reviewed";

type ReviewItem = {
  author: string;
  category: string;
  id: string;
  status: ReviewStatus;
  submitted: string;
  title: string;
  type: "Text" | "Photo" | "Video";
};

type ReviewRecord = {
  id: string;
  author: string;
  title: string;
  decision: "approved" | "changes";
  recorded: string;
};

const sampleWeeklyActivity = [
  { day: "Mon", date: "Nov 10, 2026", posts: 8, comments: 18, activeUsers: 52 },
  { day: "Tue", date: "Nov 11, 2026", posts: 12, comments: 26, activeUsers: 64 },
  { day: "Wed", date: "Nov 12, 2026", posts: 7, comments: 14, activeUsers: 48 },
  { day: "Thu", date: "Nov 13, 2026", posts: 15, comments: 31, activeUsers: 76 },
  { day: "Fri", date: "Nov 14, 2026", posts: 11, comments: 23, activeUsers: 68 },
  { day: "Sat", date: "Nov 15, 2026", posts: 18, comments: 38, activeUsers: 86 },
  { day: "Sun", date: "Nov 16, 2026", posts: 15, comments: 29, activeUsers: 72 },
];

type ChartMetric = "posts" | "comments" | "activeUsers";
const chartMetricLabels: Record<ChartMetric, string> = { posts: "Posts", comments: "Comments", activeUsers: "Active users" };

const initialQueue: ReviewItem[] = [
  {
    id: "review-wireframe",
    author: "Mika Santos",
    category: "UI/UX",
    title: "Finished the first wireframe for my portfolio project",
    type: "Photo",
    submitted: "12 min ago",
    status: "approved",
  },
  {
    id: "review-workout",
    author: "Bea Cruz",
    category: "Fitness",
    title: "Showing up for a short workout still counts",
    type: "Text",
    submitted: "38 min ago",
    status: "pending",
  },
  {
    id: "review-javascript",
    author: "Luis Reyes",
    category: "Coding",
    title: "A small JavaScript lesson from today",
    type: "Video",
    submitted: "1 hour ago",
    status: "approved",
  },
];

const filters: ReviewFilter[] = ["All sample posts", "Needs review", "Reviewed"];

function ReviewTypeIcon({ type }: { type: ReviewItem["type"] }) {
  const Icon = {
    Photo: FileImage,
    Text: FileText,
    Video: Play,
  }[type];
  return <Icon size={16} aria-hidden="true" />;
}

export type AdminSection = "overview" | "review-queue" | "members" | "analytics" | "records" | "community-pulse" | "rewards" | "safety" | "notifications" | "settings";

const adminRoutes: Record<AdminSection, string> = {
  overview: "/admin",
  "review-queue": "/admin/content",
  members: "/admin/members",
  analytics: "/admin/analytics",
  records: "/admin/records",
  "community-pulse": "/admin/community",
  rewards: "/admin/rewards",
  safety: "/admin/safety",
  notifications: "/admin/notifications",
  settings: "/admin/settings",
};

const adminSectionTitles: Record<AdminSection, string> = {
  overview: "Admin dashboard",
  "review-queue": "Content review",
  members: "Members",
  analytics: "Analytics",
  records: "Review records",
  "community-pulse": "Community pulse",
  rewards: "Rewards",
  safety: "Safety & review",
  notifications: "Notifications",
  settings: "Admin settings",
};

const demoMembers = [
  { id: "member-1", name: "Mika Santos", email: "mika.santos@example.com", status: "Active", joined: "Nov 12, 2026", posts: 18, activity: "Posted a portfolio update" },
  { id: "member-2", name: "Bea Cruz", email: "bea.cruz@example.com", status: "Active", joined: "Nov 08, 2026", posts: 12, activity: "Submitted a fitness check-in" },
  { id: "member-3", name: "Luis Reyes", email: "luis.reyes@example.com", status: "Active", joined: "Oct 31, 2026", posts: 9, activity: "Completed a coding goal" },
  { id: "member-4", name: "Ana Lim", email: "ana.lim@example.com", status: "Warned", joined: "Oct 20, 2026", posts: 5, activity: "Warning issued in demo" },
  { id: "member-5", name: "Carlo Dela Cruz", email: "carlo.delacruz@example.com", status: "Suspended", joined: "Sep 17, 2026", posts: 3, activity: "Suspended in demo" },
] as const;

const demoNotifications = [
  { id: "notification-1", title: "New post needs moderation", detail: "Bea Cruz submitted a fitness update.", type: "Moderation", time: "8 min ago", unread: true },
  { id: "notification-2", title: "Reported content received", detail: "A sample report was added to the review queue.", type: "Safety", time: "42 min ago", unread: true },
  { id: "notification-3", title: "New member registered", detail: "Carlo Dela Cruz joined the community.", type: "Members", time: "Today, 8:10 AM", unread: false },
  { id: "notification-4", title: "Reward activity recorded", detail: "A simulated reward was attached to a sample post.", type: "Rewards", time: "Yesterday", unread: false },
];

const demoAuditLog = [
  { id: "log-1", admin: "You", action: "Approved sample post", target: "Mika Santos · Wireframe update", time: "Today, 9:42 AM", status: "Completed" },
  { id: "log-2", admin: "You", action: "Exported review records", target: "Review records · CSV", time: "Today, 9:30 AM", status: "Completed" },
  { id: "log-3", admin: "Demo moderator", action: "Issued member warning", target: "Ana Lim", time: "Yesterday, 4:18 PM", status: "Demo only" },
  { id: "log-4", admin: "Demo moderator", action: "Suspended member", target: "Carlo Dela Cruz", time: "Yesterday, 3:56 PM", status: "Demo only" },
] as const;

const demoRecentActivity = [
  { id: "activity-1", name: "Mika Santos", action: "post approved", target: "Portfolio wireframe", time: "9:42 AM", tone: "success" },
  { id: "activity-2", name: "Bea Cruz", action: "submitted a post", target: "Fitness check-in", time: "9:18 AM", tone: "info" },
  { id: "activity-3", name: "Luis Reyes", action: "earned a milestone", target: "JavaScript basics", time: "8:56 AM", tone: "reward" },
  { id: "activity-4", name: "Ana Lim", action: "received a warning", target: "Community guidelines", time: "Yesterday", tone: "warning" },
] as const;

export function AdminPage({ section = "overview" }: { section?: AdminSection }) {
  const [queue, setQueue] = useState(initialQueue);
  const [reviewRecords, setReviewRecords] = useState<ReviewRecord[]>([
    { id: "record-1", author: "Mika Santos", title: "Finished the first wireframe for my portfolio project", decision: "approved", recorded: "Today, 9:42 AM" },
    { id: "record-2", author: "Luis Reyes", title: "A small JavaScript lesson from today", decision: "approved", recorded: "Today, 9:10 AM" },
  ]);
  const [filter, setFilter] = useState<ReviewFilter>("All sample posts");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [memberStatus, setMemberStatus] = useState<"All statuses" | "Active" | "Warned" | "Suspended">("All statuses");
  const [analyticsRange, setAnalyticsRange] = useState<"7 days" | "30 days" | "90 days">("7 days");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("posts");
  const [hoveredChartPoint, setHoveredChartPoint] = useState<number | null>(null);
  const [notifications, setNotifications] = useState(demoNotifications);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    void (async () => {
      const { data: posts } = await client.from("posts").select("id, author_id, title, category, created_at, attachment_type").eq("status", "pending").order("created_at", { ascending: false });
      if (!posts?.length) return;
      const { data: profiles } = await client.from("profiles").select("id, display_name").in("id", posts.map((post) => post.author_id));
      const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.display_name]));
      setQueue(posts.map((post) => ({ id: post.id, author: names.get(post.author_id) || "Member", category: post.category, title: post.title, type: post.attachment_type === "video" ? "Video" : post.attachment_type === "image" ? "Photo" : "Text", submitted: new Date(post.created_at).toLocaleString(), status: "pending" })));
    })();
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [sidebarOpen]);

  const pendingCount = queue.filter((item) => item.status === "pending").length;
  const reviewedCount = queue.length - pendingCount;
  const approvalRate = reviewedCount
    ? Math.round((queue.filter((item) => item.status === "approved").length / reviewedCount) * 100)
    : 0;
  const sampleRewardValue = queue
    .filter((item) => item.status === "approved")
    .reduce((total, item) => total + (item.type === "Video" ? 5 : 1), 0);
  const categoryCounts = [...new Set(queue.map((item) => item.category))].map(
    (category) => ({
      category,
      count: queue.filter((item) => item.category === category).length,
    }),
  );
  const maxCategoryPosts = Math.max(
    1,
    ...categoryCounts.map((item) => item.count),
  );
  const visibleQueue = useMemo(() => {
    const search = query.trim().toLowerCase();
    return queue.filter((item) => {
      const matchesStatus =
        filter === "All sample posts" ||
        (filter === "Needs review"
          ? item.status === "pending"
          : item.status !== "pending");
      const matchesSearch =
        !search ||
        `${item.author} ${item.category} ${item.title} ${item.type}`
          .toLowerCase()
          .includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [filter, query, queue]);
  const visibleRecords = reviewRecords.filter((record) =>
    `${record.author} ${record.title} ${record.decision}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const visibleDemoMembers = demoMembers.filter((member) => {
    const matchesSearch = `${member.name} ${member.email} ${member.status}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesSearch && (memberStatus === "All statuses" || member.status === memberStatus);
  });
  const unreadNotifications = notifications.filter((item) => item.unread).length;

  async function updateReview(id: string, status: Exclude<ReviewStatus, "pending">) {
    const review = queue.find((item) => item.id === id);
    if (!review) return;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from("posts").update({ status: status === "approved" ? "approved" : "rejected" }).eq("id", id);
      if (error) { setNotice(error.message); return; }
    }
    setQueue((current) =>
      current.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    setReviewRecords((current) => [
      { id: `${id}-${Date.now()}`, author: review.author, title: review.title, decision: status, recorded: "Just now" },
      ...current,
    ]);
    setNotice(
      `${review.author}'s post marked ${status === "approved" ? "approved" : "needs changes"}. No reward was issued automatically.`,
    );
  }

  function exportReviewRecords() {
    const rows = [["Author", "Post", "Decision", "Recorded"], ...reviewRecords.map((record) => [record.author, record.title, record.decision, record.recorded])];
    const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sikap-demo-review-records.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminGate>
    <div className="admin-console">
      <header className="admin-topbar">
        <div className="admin-topbar__inner">
          <button aria-controls="admin-section-links" aria-expanded={sidebarOpen} aria-label={sidebarOpen ? "Close admin navigation" : "Open admin navigation"} className="admin-mobile-menu" onClick={() => setSidebarOpen((open) => !open)} type="button">
            {sidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
          <Link className="admin-brand" href="/admin" aria-label="SIKAP admin preview" prefetch={false}>
            <BrandWordmark />
          </Link>
          <label className="feed-search admin-topbar__search">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="Search dashboard"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search dashboard"
              type="search"
              value={query}
            />
          </label>
          <div className="admin-topbar__actions">
            <ThemeToggle />
            <Link className="button button--secondary button--md admin-topbar__back" href="/home" prefetch={false}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to community
            </Link>
          </div>
        </div>
      </header>

      <div className={`admin-layout${sidebarCollapsed ? " admin-layout--sidebar-collapsed" : ""}`}>
        {sidebarOpen ? <button aria-label="Close admin navigation" className="admin-sidebar__backdrop" onClick={() => setSidebarOpen(false)} type="button" /> : null}
        <aside className={`admin-sidebar${sidebarOpen ? " admin-sidebar--open" : ""}${sidebarCollapsed ? " admin-sidebar--collapsed" : ""}`} aria-label="Admin navigation">
          <div className="admin-sidebar__title-row"><p className="admin-sidebar__title">Workspace</p><button className="admin-sidebar__collapse" aria-label={sidebarCollapsed ? "Expand admin navigation" : "Collapse admin navigation"} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} type="button">{sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</button></div>
          <div className="admin-sidebar__drawer-header"><Link className="admin-brand admin-sidebar__brand" href="/admin" aria-label="SIKAP admin dashboard" prefetch={false}><BrandWordmark /></Link><button aria-label="Close admin navigation" onClick={() => setSidebarOpen(false)} type="button"><X size={18} aria-hidden="true" /></button></div>
          <nav className="admin-section-nav" id="admin-section-links" aria-label="Admin dashboard sections">
            <Link aria-current={section === "overview" ? "page" : undefined} className={section === "overview" ? "is-active" : undefined} href={adminRoutes.overview} onClick={() => setSidebarOpen(false)}><LayoutDashboard size={17} aria-hidden="true" />Dashboard</Link>
            <Link aria-current={section === "review-queue" ? "page" : undefined} className={section === "review-queue" ? "is-active" : undefined} href={adminRoutes["review-queue"]} onClick={() => setSidebarOpen(false)}><FileText size={17} aria-hidden="true" />Content review<span className="admin-sidebar__count">{pendingCount}</span></Link>
            <Link aria-current={section === "members" ? "page" : undefined} className={section === "members" ? "is-active" : undefined} href={adminRoutes.members} onClick={() => setSidebarOpen(false)}><Users size={17} aria-hidden="true" />Members</Link>
            <Link aria-current={section === "analytics" ? "page" : undefined} className={section === "analytics" ? "is-active" : undefined} href={adminRoutes.analytics} onClick={() => setSidebarOpen(false)}><BarChart3 size={17} aria-hidden="true" />Analytics</Link>
            <Link aria-current={section === "records" ? "page" : undefined} className={section === "records" ? "is-active" : undefined} href={adminRoutes.records} onClick={() => setSidebarOpen(false)}><History size={17} aria-hidden="true" />Review records</Link>
            <Link aria-current={section === "community-pulse" ? "page" : undefined} className={section === "community-pulse" ? "is-active" : undefined} href={adminRoutes["community-pulse"]} onClick={() => setSidebarOpen(false)}><Users size={17} aria-hidden="true" />Community pulse</Link>
            <Link aria-current={section === "rewards" ? "page" : undefined} className={section === "rewards" ? "is-active" : undefined} href={adminRoutes.rewards} onClick={() => setSidebarOpen(false)}><Wallet size={17} aria-hidden="true" />Rewards</Link>
            <Link aria-current={section === "safety" ? "page" : undefined} className={section === "safety" ? "is-active" : undefined} href={adminRoutes.safety} onClick={() => setSidebarOpen(false)}><ShieldCheck size={17} aria-hidden="true" />Safety & review</Link>
            <Link aria-current={section === "notifications" ? "page" : undefined} className={section === "notifications" ? "is-active" : undefined} href={adminRoutes.notifications} onClick={() => setSidebarOpen(false)}><Bell size={17} aria-hidden="true" />Notifications{unreadNotifications ? <span className="admin-sidebar__count">{unreadNotifications}</span> : null}</Link>
            <Link aria-current={section === "settings" ? "page" : undefined} className={section === "settings" ? "is-active" : undefined} href={adminRoutes.settings} onClick={() => setSidebarOpen(false)}><Settings size={17} aria-hidden="true" />Settings</Link>
          </nav>
        </aside>
        <main className="app-page admin-page">
        <header className="app-page__heading">
          <div>
            <p className="eyebrow">
              <ShieldCheck size={15} aria-hidden="true" /> ADMIN PREVIEW
            </p>
            <h1>{adminSectionTitles[section]}</h1>
            <p>{section === "overview" ? "Community activity, member snapshots, review queue, and rewards." : `${adminSectionTitles[section]} workspace.`}</p>
          </div>
          <Badge variant="info">Demo data · no real admin access</Badge>
        </header>

        <div className="admin-demo-banner" role="note">
          <ShieldCheck size={17} aria-hidden="true" />
          <p>
            Authentication, permission checks, verification, and live moderation are not connected yet.
          </p>
        </div>

        {notice ? (
          <p className="feed-notice" role="status">
            <Check size={15} aria-hidden="true" />
            {notice}
          </p>
        ) : null}

        {section === "overview" ? <section className="admin-dashboard-section" id="overview">
          <div className="admin-section-heading">
            <div>
              <h2>Community overview</h2>
              <p>Current sample totals for this front-end preview.</p>
            </div>
            <span className="app-sample-label">Illustrative data</span>
          </div>
        <section className="admin-metrics" aria-label="Sample community metrics">
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--blue" aria-hidden="true">
              <Users size={18} />
            </span>
            <span className="admin-metric__value">248</span>
            <span className="admin-metric__label">Community members</span>
            <small>Sample total</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--amber" aria-hidden="true">
              <FileText size={18} />
            </span>
            <span className="admin-metric__value">{queue.length}</span>
            <span className="admin-metric__label">Sample posts</span>
            <small>Across {categoryCounts.length} topics</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--amber" aria-hidden="true">
              <Clock3 size={18} />
            </span>
            <span className="admin-metric__value">{pendingCount}</span>
            <span className="admin-metric__label">Needs review</span>
            <small>{reviewedCount} reviewed in this demo</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--green" aria-hidden="true">
              <CircleDollarSign size={18} />
            </span>
            <span className="admin-metric__value">₱{sampleRewardValue}</span>
            <span className="admin-metric__label">Sample reward value</span>
            <small>Illustrative only · not issued</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--green" aria-hidden="true"><ShieldCheck size={18} /></span>
            <span className="admin-metric__value">{approvalRate}%</span>
            <span className="admin-metric__label">Approval rate</span>
            <small>Based on reviewed sample posts</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--blue" aria-hidden="true"><Activity size={18} /></span>
            <span className="admin-metric__value">64%</span>
            <span className="admin-metric__label">Engagement rate</span>
            <small className="admin-metric__comparison">↑ 8.4% vs last week</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--blue" aria-hidden="true"><UserCheck size={18} /></span>
            <span className="admin-metric__value">86</span>
            <span className="admin-metric__label">Active today</span>
            <small className="admin-metric__comparison">↑ 12 members</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--green" aria-hidden="true"><UserRound size={18} /></span>
            <span className="admin-metric__value">24</span>
            <span className="admin-metric__label">New this week</span>
            <small className="admin-metric__comparison">↑ 14.2% vs last week</small>
          </article>
          <article className="admin-metric">
            <span className="admin-metric__icon admin-metric__icon--amber" aria-hidden="true"><AlertTriangle size={18} /></span>
            <span className="admin-metric__value">2</span>
            <span className="admin-metric__label">Reports to review</span>
            <small>Demo queue only</small>
          </article>
        </section>

        <section className="admin-insights-grid admin-overview-panels" aria-label="Dashboard details">
          <article className="admin-insight-card">
            <div className="admin-section-heading">
              <div><h2>Weekly activity</h2><p>Hover a point to inspect the exact daily value</p></div>
              <BarChart3 size={17} aria-hidden="true" />
            </div>
            <div className="admin-chart-switcher" role="group" aria-label="Choose activity metric">{(Object.keys(chartMetricLabels) as ChartMetric[]).map((metric) => <button className={chartMetric === metric ? "is-active" : undefined} key={metric} onClick={() => { setChartMetric(metric); setHoveredChartPoint(null); }} type="button">{chartMetricLabels[metric]}</button>)}</div>
            <div className="admin-activity-chart admin-activity-chart--interactive" role="img" aria-label={`${chartMetricLabels[chartMetric]} for Monday through Sunday`}>
              {sampleWeeklyActivity.map((point, index) => { const value = point[chartMetric]; const isHovered = hoveredChartPoint === index; return <button aria-label={`${point.date}: ${value} ${chartMetricLabels[chartMetric]}`} className={`admin-activity-chart__column${isHovered ? " is-hovered" : ""}`} key={point.day} onFocus={() => setHoveredChartPoint(index)} onMouseEnter={() => setHoveredChartPoint(index)} onMouseLeave={() => setHoveredChartPoint(null)} onBlur={() => setHoveredChartPoint(null)} type="button"><strong>{value}</strong><span className="admin-activity-chart__guide" /><span className="admin-activity-chart__bar" style={{ height: `${(value / 90) * 100}%` }} /><small>{point.day}</small>{isHovered ? <span className="admin-chart-tooltip" role="status"><strong>{point.date}</strong><span>{chartMetricLabels[chartMetric]} <b>{value}</b></span><i /></span> : null}</button>; })}
            </div>
          </article>

          <article className="admin-insight-card">
            <div className="admin-section-heading">
              <div><h2>Content by topic</h2><p>{categoryCounts.length} topics represented in the current post list</p></div>
              <Users size={17} aria-hidden="true" />
            </div>
            <div className="admin-topic-list">
              {categoryCounts.map(({ category, count }) => <div className="admin-topic-row" key={category}><span>{category}</span><span className="admin-topic-row__track"><span style={{ width: `${(count / maxCategoryPosts) * 100}%` }} /></span><strong>{count}</strong></div>)}
            </div>
            <Link className="admin-panel-link" href={adminRoutes["community-pulse"]}>View community pulse <ArrowLeft size={14} aria-hidden="true" /></Link>
          </article>

          <article className="admin-insight-card">
            <div className="admin-section-heading">
              <div><h2>Needs attention</h2><p>Posts waiting for a moderator decision</p></div>
              <Clock3 size={17} aria-hidden="true" />
            </div>
            {queue.filter((item) => item.status === "pending").length ? queue.filter((item) => item.status === "pending").map((item) => <div className="admin-overview-list-row" key={item.id}><span><strong>{item.title}</strong><small>{item.author} · {item.category} · {item.submitted}</small></span><Badge variant="info">Pending</Badge></div>) : <p className="admin-reward-note">No posts are waiting for review.</p>}
            <Link className="admin-panel-link" href={adminRoutes["review-queue"]}>Open content review <ArrowLeft size={14} aria-hidden="true" /></Link>
          </article>

          <article className="admin-insight-card">
            <div className="admin-section-heading">
              <div><h2>Recent decisions</h2><p>Latest entries in the review record</p></div>
              <History size={17} aria-hidden="true" />
            </div>
            {reviewRecords.slice(0, 4).map((record) => <div className="admin-overview-list-row" key={record.id}><span><strong>{record.author}</strong><small>{record.title} · {record.recorded}</small></span><Badge variant={record.decision === "approved" ? "success" : "info"}>{record.decision === "approved" ? "Approved" : "Changes"}</Badge></div>)}
            <Link className="admin-panel-link" href={adminRoutes.records}>View all review records <ArrowLeft size={14} aria-hidden="true" /></Link>
          </article>
          <article className="admin-insight-card admin-activity-feed-card">
            <div className="admin-section-heading">
              <div><h2>Recent activity</h2><p>Latest member and moderator events</p></div>
              <Activity size={17} aria-hidden="true" />
            </div>
            <div className="admin-activity-feed">{demoRecentActivity.map((item) => <div className="admin-activity-feed__item" key={item.id}><span className={`admin-activity-feed__dot admin-activity-feed__dot--${item.tone}`} /><span><strong>{item.name}</strong> {item.action}<small>{item.target} · {item.time}</small></span></div>)}</div>
            <Link className="admin-panel-link" href={adminRoutes.records}>Open activity logs <ArrowLeft size={14} aria-hidden="true" /></Link>
          </article>
        </section>
        </section> : null}

        {section === "analytics" ? <section className="admin-dashboard-section" id="analytics">
          <div className="admin-section-heading"><div><h2>Analytics</h2><p>Explore activity patterns across the community.</p></div><div className="admin-toolbar"><label className="admin-select"><span className="sr-only">Analytics date range</span><select value={analyticsRange} onChange={(event) => setAnalyticsRange(event.target.value as typeof analyticsRange)}><option>7 days</option><option>30 days</option><option>90 days</option></select><ChevronDown size={15} aria-hidden="true" /></label><span className="app-sample-label">Sample data</span></div></div>
          <div className="admin-metrics admin-analytics-metrics"><article className="admin-metric"><span className="admin-metric__value">86</span><span className="admin-metric__label">Daily active users</span><small className="admin-metric__comparison">↑ 8.4%</small></article><article className="admin-metric"><span className="admin-metric__value">72</span><span className="admin-metric__label">Engaged posts</span><small>Across {analyticsRange}</small></article><article className="admin-metric"><span className="admin-metric__value">91%</span><span className="admin-metric__label">Approval rate</span><small>12 approved · 1 rejected</small></article><article className="admin-metric"><span className="admin-metric__value">3.8</span><span className="admin-metric__label">Avg. interactions</span><small>Likes and comments</small></article></div>
          <div className="admin-analytics-grid">
            <article className="admin-insight-card">
              <div className="admin-section-heading"><div><h3>Community activity</h3><p>Posts and active members · {analyticsRange}</p></div><BarChart3 size={17} aria-hidden="true" /></div>
              <div className="admin-chart-switcher" role="group" aria-label="Choose analytics metric">{(Object.keys(chartMetricLabels) as ChartMetric[]).map((metric) => <button className={chartMetric === metric ? "is-active" : undefined} key={metric} onClick={() => { setChartMetric(metric); setHoveredChartPoint(null); }} type="button">{chartMetricLabels[metric]}</button>)}</div>
              <div className="admin-activity-chart admin-activity-chart--interactive" role="img" aria-label={`${chartMetricLabels[chartMetric]} analytics chart`}>
                {sampleWeeklyActivity.map((point, index) => { const value = point[chartMetric]; const isHovered = hoveredChartPoint === index; return <button aria-label={`${point.date}: ${value} ${chartMetricLabels[chartMetric]}`} className={`admin-activity-chart__column${isHovered ? " is-hovered" : ""}`} key={point.day} onFocus={() => setHoveredChartPoint(index)} onMouseEnter={() => setHoveredChartPoint(index)} onMouseLeave={() => setHoveredChartPoint(null)} onBlur={() => setHoveredChartPoint(null)} type="button"><strong>{value}</strong><span className="admin-activity-chart__guide" /><span className="admin-activity-chart__bar" style={{ height: `${(value / 90) * 100}%` }} /><small>{point.day}</small>{isHovered ? <span className="admin-chart-tooltip" role="status"><strong>{point.date}</strong><span>{chartMetricLabels[chartMetric]} <b>{value}</b></span><i /></span> : null}</button>; })}
              </div>
            </article>
            <article className="admin-insight-card">
              <div className="admin-section-heading"><div><h3>Review outcomes</h3><p>Current sample queue</p></div><ShieldCheck size={17} aria-hidden="true" /></div>
              <div className="admin-outcome-row"><span>Approved</span><strong>{queue.filter((item) => item.status === "approved").length}</strong></div>
              <div className="admin-outcome-row"><span>Needs changes</span><strong>{queue.filter((item) => item.status === "changes").length}</strong></div>
              <div className="admin-outcome-row"><span>Pending</span><strong>{pendingCount}</strong></div>
              <div className="admin-topic-list"><div className="admin-topic-row"><span>UI/UX</span><span className="admin-topic-row__track"><span style={{ width: "78%" }} /></span><strong>42%</strong></div><div className="admin-topic-row"><span>Fitness</span><span className="admin-topic-row__track"><span style={{ width: "55%" }} /></span><strong>31%</strong></div><div className="admin-topic-row"><span>Coding</span><span className="admin-topic-row__track"><span style={{ width: "37%" }} /></span><strong>27%</strong></div></div>
            </article>
            <article className="admin-insight-card"><div className="admin-section-heading"><div><h3>Member growth</h3><p>New registrations across {analyticsRange}</p></div><Users size={17} aria-hidden="true" /></div><div className="admin-growth-chart" role="img" aria-label="Illustrative member growth chart"><span style={{ height: "28%" }} /><span style={{ height: "42%" }} /><span style={{ height: "36%" }} /><span style={{ height: "61%" }} /><span style={{ height: "56%" }} /><span style={{ height: "78%" }} /><span style={{ height: "92%" }} /></div><div className="admin-chart-labels"><span>Week 1</span><span>Week 7</span></div></article>
            <article className="admin-insight-card"><div className="admin-section-heading"><div><h3>Engagement summary</h3><p>What members interact with most</p></div><Activity size={17} aria-hidden="true" /></div><div className="admin-outcome-row"><span>Likes</span><strong>248</strong></div><div className="admin-outcome-row"><span>Comments</span><strong>64</strong></div><div className="admin-outcome-row"><span>Shares</span><strong>18</strong></div><p className="admin-reward-note">Analytics are illustrative until a backend data source is connected.</p></article>
          </div>
        </section> : null}

        {section === "review-queue" ? <section className="admin-queue admin-dashboard-section" id="review-queue">
          <div className="app-section-heading">
            <div>
              <h2>Post review queue</h2>
              <p>Read the sample post and record a demo-only decision.</p>
            </div>
            <span className="app-sample-label">Human review preview</span>
          </div>

          <div className="admin-queue__filters" aria-label="Filter review queue">
            {filters.map((option) => (
              <button
                aria-pressed={filter === option}
                className={
                  filter === option
                    ? "goal-filter goal-filter--active"
                    : "goal-filter"
                }
                key={option}
                onClick={() => setFilter(option)}
                type="button"
              >
                {option}
              </button>
            ))}
          </div>

          {visibleQueue.length ? (
            <div className="admin-review-list">
              {visibleQueue.map((item) => (
                <article className="admin-review-card" key={item.id}>
                  <div className="admin-review-card__header">
                    <span className="admin-review-type">
                      <ReviewTypeIcon type={item.type} />
                      {item.type} · {item.category}
                    </span>
                    <span className="admin-review-card__time">{item.submitted}</span>
                  </div>
                  <div>
                    <strong className="admin-review-card__author">{item.author}</strong>
                    <h3>{item.title}</h3>
                  </div>
                  <div className="admin-review-card__footer">
                    {item.status === "pending" ? (
                      <>
                        <Badge variant="info" icon={<Clock3 size={13} />}>
                          Needs human review
                        </Badge>
                        <div className="admin-review-card__actions">
                          <Button
                            onClick={() => updateReview(item.id, "changes")}
                            size="sm"
                            variant="secondary"
                          >
                            Request changes
                          </Button>
                          <Button
                            onClick={() => updateReview(item.id, "approved")}
                            size="sm"
                          >
                            Approve sample
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Badge variant={item.status === "approved" ? "success" : "info"}>
                        {item.status === "approved"
                          ? "Approved in demo"
                          : "Changes requested"}
                      </Badge>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="feed-empty">
              <ShieldCheck size={20} aria-hidden="true" />
              <strong>No sample posts match</strong>
              <span>Try another queue filter or search term.</span>
              <button
                className="landing-text-link"
                onClick={() => {
                  setFilter("All sample posts");
                  setQuery("");
                }}
                type="button"
              >
                Show all sample posts
              </button>
            </div>
          )}
        </section> : null}

        {section === "members" ? <section className="admin-dashboard-section" id="members">
          <div className="admin-section-heading">
            <div>
              <h2>Member directory</h2>
              <p>Search members, inspect account status, and review activity.</p>
            </div>
            <span className="app-sample-label">Demo directory · no account changes</span>
          </div>
          <div className="admin-toolbar admin-member-toolbar"><label className="feed-search"><Search size={16} aria-hidden="true" /><input aria-label="Search members" placeholder="Search name or email" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="admin-select"><span className="sr-only">Filter member status</span><select value={memberStatus} onChange={(event) => setMemberStatus(event.target.value as typeof memberStatus)}><option>All statuses</option><option>Active</option><option>Warned</option><option>Suspended</option></select><ChevronDown size={15} aria-hidden="true" /></label></div>
          <div className="admin-records-table-wrap"><table className="admin-records-table admin-members-table"><thead><tr><th>Member</th><th>Status</th><th>Joined</th><th>Posts</th><th>Latest activity</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visibleDemoMembers.map((member) => <tr key={member.id}><td><div className="admin-table-member"><span className="admin-member-card__avatar" aria-hidden="true">{member.name.split(" ").map((part) => part[0]).join("")}</span><span><strong>{member.name}</strong><small>{member.email}</small></span></div></td><td><Badge variant={member.status === "Active" ? "success" : member.status === "Warned" ? "info" : "error"}>{member.status}</Badge></td><td>{member.joined}</td><td>{member.posts}</td><td>{member.activity}</td><td><button className="admin-icon-button" type="button" title={`Manage ${member.name}`} onClick={() => { setNotice(`${member.name}'s account controls are demo-only. Backend permissions are not connected.`); }}><MoreHorizontal size={18} aria-hidden="true" /></button></td></tr>)}</tbody></table>{!visibleDemoMembers.length ? <div className="feed-empty"><UserRound size={20} aria-hidden="true" /><strong>No members match</strong><span>Try another search or status filter.</span></div> : null}</div>
        </section> : null}

        {section === "records" ? <section className="admin-dashboard-section" id="records">
          <div className="admin-section-heading">
            <div><h2>Admin activity logs</h2><p>Searchable audit history for admin actions and moderation decisions.</p></div>
            <Button onClick={exportReviewRecords} size="sm" variant="secondary"><Download size={15} aria-hidden="true" /> Export CSV</Button>
          </div>
          <div className="admin-demo-banner" role="note"><History size={17} aria-hidden="true" /><p>Audit events are recorded locally for this demo. Persistent audit logs require backend storage and authenticated admin identities.</p></div>
          <div className="admin-records-table-wrap"><table className="admin-records-table"><thead><tr><th>Admin</th><th>Action</th><th>Affected member or post</th><th>Date and time</th><th>Status</th></tr></thead><tbody>{demoAuditLog.filter((log) => `${log.admin} ${log.action} ${log.target} ${log.status}`.toLowerCase().includes(query.trim().toLowerCase())).map((log) => <tr key={log.id}><td>{log.admin}</td><td>{log.action}</td><td>{log.target}</td><td>{log.time}</td><td><Badge variant={log.status === "Completed" ? "success" : "info"}>{log.status}</Badge></td></tr>)}</tbody></table></div>
          <div className="admin-records-table-wrap">
            <table className="admin-records-table">
              <thead><tr><th>Member</th><th>Sample post</th><th>Decision</th><th>Recorded</th></tr></thead>
              <tbody>{visibleRecords.map((record) => <tr key={record.id}><td>{record.author}</td><td>{record.title}</td><td><Badge variant={record.decision === "approved" ? "success" : "info"}>{record.decision === "approved" ? "Approved" : "Changes requested"}</Badge></td><td>{record.recorded}</td></tr>)}</tbody>
            </table>
            {!visibleRecords.length ? <p className="admin-reward-note">No sample review records match your search.</p> : null}
          </div>
        </section> : null}

        {section === "community-pulse" || section === "rewards" ? <section className="admin-insights-grid" id={section}>
          {section === "community-pulse" ? <article className="admin-insight-card">
            <div className="admin-section-heading">
              <div>
                <h2>Community pulse</h2>
                <p>Sample posts by growth topic.</p>
              </div>
              <Users size={17} aria-hidden="true" />
            </div>
            <div className="admin-topic-list">
              {categoryCounts.map(({ category, count }) => (
                <div className="admin-topic-row" key={category}>
                  <span>{category}</span>
                  <span className="admin-topic-row__track">
                    <span
                      style={{
                        width: `${(count / maxCategoryPosts) * 100}%`,
                      }}
                    />
                  </span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </article> : null}

          {section === "rewards" ? <article className="admin-insight-card" id="rewards">
            <div className="admin-section-heading">
              <div>
                <h2>Reward guide</h2>
                <p>Simulated examples from approved sample posts.</p>
              </div>
              <Wallet size={17} aria-hidden="true" />
            </div>
            <div className="admin-reward-row">
              <span><FileText size={15} aria-hidden="true" /> Text or photo</span>
              <strong>₱1 · simulated</strong>
            </div>
            <div className="admin-reward-row">
              <span><Play size={15} aria-hidden="true" /> Video</span>
              <strong>₱5 · simulated</strong>
            </div>
            <div className="admin-reward-total">
              <span>Approved sample value</span>
              <strong>₱{sampleRewardValue}</strong>
            </div>
            <p className="admin-reward-note">
              No money is transferred or guaranteed. Demo review actions do not issue rewards.
            </p>
          </article> : null}
        </section> : null}

        {section === "notifications" ? <section className="admin-dashboard-section" id="notifications">
          <div className="admin-section-heading"><div><h2>Notifications center</h2><p>Stay on top of moderation, member, safety, and reward activity.</p></div><Button size="sm" variant="secondary" onClick={() => setNotifications((items) => items.map((item) => ({ ...item, unread: false })))}><CheckCircle2 size={15} aria-hidden="true" /> Mark all as read</Button></div>
          <div className="admin-notification-list">{notifications.map((item) => <article className={`admin-notification-card${item.unread ? " is-unread" : ""}`} key={item.id}><span className="admin-notification-icon"><Bell size={17} aria-hidden="true" /></span><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.type} · {item.time}</small></div><button className="admin-text-button" type="button" onClick={() => setNotifications((items) => items.map((current) => current.id === item.id ? { ...current, unread: false } : current))}>{item.unread ? "Mark read" : "Read"}</button></article>)}</div>
          <div className="admin-demo-banner" role="note"><Bell size={17} aria-hidden="true" /><p>Notifications are local demo state. A production version needs event subscriptions and persistent read status.</p></div>
        </section> : null}

        {section === "settings" ? <section className="admin-dashboard-section" id="settings">
          <div className="admin-section-heading"><div><h2>Admin settings</h2><p>Configure the workspace experience and review permissions.</p></div><span className="app-sample-label">Demo configuration</span></div>
          <div className="admin-settings-grid"><article className="admin-insight-card"><div className="admin-section-heading"><div><h3>Admin profile</h3><p>Signed in as demo administrator</p></div><UserRound size={17} aria-hidden="true" /></div><label className="admin-setting-row"><span>Display name</span><input defaultValue="SIKAP Admin" /></label><label className="admin-setting-row"><span>Email</span><input defaultValue="admin@sikap.demo" type="email" /></label><p className="admin-reward-note">Authentication and profile persistence require backend integration.</p></article><article className="admin-insight-card"><div className="admin-section-heading"><div><h3>Roles and permissions</h3><p>Role-based access control preview</p></div><ShieldCheck size={17} aria-hidden="true" /></div><label className="admin-setting-row"><span>Current role</span><select defaultValue="Community moderator"><option>Community moderator</option><option>Administrator</option><option>Read-only analyst</option></select></label><div className="admin-permission-list"><span><CheckCircle2 size={15} /> Review content</span><span><CheckCircle2 size={15} /> View analytics</span><span><AlertTriangle size={15} /> Manage members · backend required</span></div></article><article className="admin-insight-card"><div className="admin-section-heading"><div><h3>Preferences</h3><p>Workspace behavior</p></div><Settings size={17} aria-hidden="true" /></div><label className="admin-setting-row"><span>Notification digest</span><select defaultValue="Daily"><option>Daily</option><option>Weekly</option><option>Off</option></select></label><label className="admin-setting-row"><span>Default date range</span><select defaultValue="7 days"><option>7 days</option><option>30 days</option><option>90 days</option></select></label><p className="admin-reward-note">Use the Theme menu in the header to switch between light and dark mode.</p></article></div>
          <Button onClick={() => { setSettingsSaved(true); setNotice("Settings saved in this demo session only."); }}><Check size={15} aria-hidden="true" /> {settingsSaved ? "Saved" : "Save preferences"}</Button>
        </section> : null}

        {section === "safety" ? <section className="admin-safety-note" id="safety">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <h2>Safety and review</h2>
            <p>
              AI verification, reports, account controls, and moderation services
              are not connected. Sample posts and decisions stay in this page only.
            </p>
          </div>
        </section> : null}
        </main>
        <aside className="admin-side-rail" aria-label="Review guidance">
          <section className="rail-section admin-rail">
            <div className="rail-heading">
              <h2>Review principles</h2>
              <ShieldCheck size={16} aria-hidden="true" />
            </div>
            <p className="rail-caption">
              AI is not proof of effort. This queue is illustrative and has no
              connection to real posts.
            </p>
            <div className="admin-rail__status">
              <span className="admin-status-dot" />
              Manual demo review
            </div>
          </section>
          <section className="rail-note">
            <span className="rail-note__icon" aria-hidden="true">
              <ShieldCheck size={16} />
            </span>
            <p>Review actions do not publish content or trigger simulated rewards.</p>
          </section>
        </aside>
      </div>
    </div>
    </AdminGate>
  );
}
