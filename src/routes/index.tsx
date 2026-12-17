import { workspaceUnreadCount } from "@/lib/messages";
import { DashboardSections, dashboardWidgetClass } from "@/components/robin/DashboardLayout";
import { comingUpAnchor } from "@/lib/job-ticket-origin";
import { WeeklySchedule } from "@/components/robin/WeeklySchedule";
import { isVisibleToEmployee, sessionsFor } from "@/lib/jobs";
import { balance } from "@/lib/finance";
import {
  Bell,
  Calendar,
  ClipboardList,
  FilePlus2,
  MessageSquare,
  Settings,
  Users,
  Zap,
  ContactRound,
} from "lucide-react";
import { type ReactNode } from "react";
import { useStore, isoDate } from "@/lib/store";
import { greeting, t, tr } from "@/lib/i18n";
import { Card, CountBadge } from "@/components/robin/ui";
import { WinterIcon } from "@/components/robin/WinterIcon";
function Tile({
  to,
  icon,
  label,
  count,
  badgeLabel,
  className,
  tourTarget,
  activeTour,
}: {
  tourTarget?: number;
  activeTour?: number | null | undefined;
  to: string;
  icon: ReactNode;
  label: string;
  count?: number;
  badgeLabel?: string;
  className?: string;
}) {
  return (
    <Link
      to={to}
      {...(to === "/estimate" ? { state: { robinFormOrigin: true } } : {})}
      data-dashboard-widget
      className={`${dashboardWidgetClass} ${activeTour != null ? (activeTour === tourTarget ? "z-30 ring-4 ring-yellow-400 shadow-xl" : "opacity-30") : ""} ${className ?? ""}`}
    >
      <CountBadge
        n={count ?? 0}
        message={to === "/messages"}
        {...(badgeLabel !== undefined ? { label: badgeLabel } : {})}
      />
      {icon}
      <span>{label}</span>
    </Link>
  );
}
function ComingUp({ memberId }: { memberId?: string }) {
  const { s, theme } = useStore();
  const rows = s.jobs
    .filter(
      (job) =>
        job.status !== "completed" &&
        job.status !== "cancelled" &&
        (!memberId || isVisibleToEmployee(s, job, memberId)),
    )
    .flatMap((job) =>
      sessionsFor(job)
        .filter((workday) => workday.status !== "cancelled")
        .map((workday) => ({
          ...workday,
          id: `${job.id}-${workday.id}`,
          jobId: job.id,
          title: job.title,
          client: s.clients.find((client) => client.id === job.clientId)?.name,
        })),
    );
  return (
    <WeeklySchedule
      lang={s.lang}
      title={t(s.lang, "comingUp")}
      sectionId={comingUpAnchor}
      scrollTwo
      start={isoDate(new Date())}
      rows={rows}
      winter={theme === "winter"}
      renderAction={(row) => (
        <Link
          to="/jobs/$id"
          params={{ id: row.jobId }}
          search={{ origin: "coming-up" }}
          state={{ robinJobOrigin: "coming-up" }}
          className="inline-flex min-h-11 items-center underline"
        >
          {tr(s.lang, "View Job Ticket")}
        </Link>
      )}
    />
  );
}
export function ContractorDash() {
  const { s, theme } = useStore();
  const count = workspaceUnreadCount(s, "contractor");
  const winter = theme === "winter";
  const L = (k: Parameters<typeof t>[1]) => t(s.lang, k);
  const unpaidCompletedInvoices = s.jobs.filter(
    (j) => j.status === "completed" && balance(s, j) > 0,
  ).length;
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
      <Card>
        <h2 className="text-2xl font-bold">
          {greeting(s.business.nickname || s.business.firstName || s.business.name, s.lang)}
        </h2>
      </Card>
      <DashboardSections
        lang={s.lang}
        disabled
        save={async () => false}
        widgets={[
          {
            id: "estimate",
            title: L("newEstimate"),
            defaultSpan: 6 as const,
            section: "lead" as const,
            content: (
              <Tile
                tourTarget={0}
                activeTour={s.tourStep}
                to="/estimate"
                icon={winter ? <WinterIcon motif="clipboard" /> : <FilePlus2 className="size-10" />}
                label={L("newEstimate")}
                className="w-full !p-2 text-lg"
              />
            ),
          },
          {
            id: "quote",
            title: L("quickQuote"),
            defaultSpan: 6 as const,
            section: "lead" as const,
            content: (
              <Link
                to="/quote"
                state={{ robinFormOrigin: true }}
                data-dashboard-widget
                data-quick-quote-action
                className={`flex w-full min-h-14 items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground shadow ${s.tourStep != null ? (s.tourStep === 1 ? "relative z-30 ring-4 ring-yellow-400 shadow-xl" : "opacity-30") : ""}`}
              >
                {winter ? (
                  <WinterIcon motif="rudolph" className="size-10" />
                ) : (
                  <Zap className="size-6 fill-current drop-shadow" aria-hidden />
                )}{" "}
                {L("quickQuote")}
              </Link>
            ),
          },
          {
            id: "clients",
            title: L("clients"),
            defaultSpan: 3 as const,
            content: (
              <Tile
                tourTarget={2}
                activeTour={s.tourStep}
                to="/clients"
                icon={winter ? <WinterIcon motif="presents" /> : <Users className="size-8" />}
                label={L("clients")}
                count={unpaidCompletedInvoices}
                badgeLabel={`${unpaidCompletedInvoices} unpaid completed-job invoices`}
              />
            ),
          },
          {
            id: "robindex",
            title: "RobIndex",
            defaultSpan: 3 as const,
            content: (
              <Tile to="/robindex" label="RobIndex" icon={<ContactRound className="size-8" />} />
            ),
          },
          {
            id: "calendar",
            title: L("calendar"),
            defaultSpan: 3 as const,
            content: (
              <Tile
                tourTarget={3}
                activeTour={s.tourStep}
                to="/calendar"
                icon={winter ? <WinterIcon motif="advent" /> : <Calendar className="size-8" />}
                label={L("calendar")}
              />
            ),
          },
          {
            id: "updates",
            title: L("updates"),
            defaultSpan: 3 as const,
            content: (
              <Tile
                to="/updates"
                icon={winter ? <WinterIcon motif="bell" /> : <Bell className="size-8" />}
                label={L("updates")}
                count={
                  s.updates.filter((item) => item.recipientId === "contractor" && !item.read).length
                }
              />
            ),
          },
          {
            id: "assignments",
            title: L("assignments"),
            defaultSpan: 3 as const,
            content: (
              <Tile
                to="/assignments"
                icon={<ClipboardList className="size-8" />}
                label={L("assignments")}
              />
            ),
          },
          {
            id: "settings",
            title: L("settings"),
            defaultSpan: 3 as const,
            content: (
              <Tile
                tourTarget={5}
                activeTour={s.tourStep}
                to="/settings"
                icon={winter ? <WinterIcon motif="wreath" /> : <Settings className="size-8" />}
                label={L("settings")}
              />
            ),
          },
          {
            id: "messages",
            title: L("messages"),
            defaultSpan: 6 as const,
            content: (
              <Tile
                tourTarget={4}
                activeTour={s.tourStep}
                to="/messages"
                icon={
                  winter ? <WinterIcon motif="envelope" /> : <MessageSquare className="size-8" />
                }
                label={L("messages")}
                count={count}
                badgeLabel={tr(s.lang, "{count} unread messages", { count })}
              />
            ),
          },
          {
            id: "coming-up",
            title: tr(s.lang, "Coming Up"),
            defaultSpan: 6 as const,
            section: "schedule" as const,
            content: <ComingUp />,
          },
        ]}
      />
    </div>
  );
}

// Keep navigation inside the popup, including job tickets.
import { createContext, useContext } from "react";
export const Navigation = createContext<(view: string) => void>(() => {});
function Link({
  to,
  params,
  state,
  search,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  to: string;
  params?: { id: string };
  state?: unknown;
  search?: unknown;
}) {
  const open = useContext(Navigation);
  return <button type="button" {...props} onClick={() => open(params?.id ?? to.slice(1))} />;
}
