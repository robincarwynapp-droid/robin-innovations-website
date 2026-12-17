import { useEffect, useRef, type ReactNode } from "react";
import { localeFor, tr, type Lang } from "@/lib/i18n";
import {
  formatWorkdayDate,
  formatWorkdayHours,
  hasWorkdayHours,
  offsetScheduleDate,
} from "@/lib/workday-format";
import { Card } from "./ui";
import { WinterIcon } from "./WinterIcon";

export type ScheduledWorkdayRow = {
  id: string;
  jobId: string;
  title: string;
  client?: string | undefined;
  date: string;
  startTime: string;
  endTime: string;
};

export function WeeklySchedule({
  lang,
  title,
  start,
  selectedDate,
  sectionId,
  rows,
  days = 7,
  winter,
  renderRow,
  renderAction,
  titleAction,
  scrollTwo = false,
}: {
  lang: Lang;
  title: string;
  start: string;
  selectedDate?: string;
  sectionId?: string;
  rows: ScheduledWorkdayRow[];
  days?: number;
  scrollTwo?: boolean;
  winter?: boolean;
  titleAction?: (title: ReactNode) => ReactNode;
  renderRow?: (row: ScheduledWorkdayRow) => ReactNode;
  renderAction?: (row: ScheduledWorkdayRow) => ReactNode;
}) {
  const end = offsetScheduleDate(start, days - 1);
  const visible = rows
    .filter((row) => row.date >= start && row.date <= end)
    .sort(
      (a, b) =>
        (a.date + a.startTime).localeCompare(b.date + b.startTime) ||
        a.title.localeCompare(b.title),
    );
  const dates = [
    ...new Set([...visible.map((row) => row.date), ...(selectedDate ? [selectedDate] : [])]),
  ].sort();
  const list = useRef<HTMLDivElement>(null);
  const limited = scrollTwo && visible.length > 2;
  const firstRowId = visible[0]?.id;
  const secondRowId = visible[1]?.id;
  useEffect(() => {
    const node = list.current;
    if (!node || !limited) return;
    const [first, second] = Array.from(node.children).slice(0, 2);
    if (!first || !second) return;
    const measure = () => {
      const a = first.querySelector("article")?.getBoundingClientRect().height ?? 0;
      const b = second.querySelector("article")?.getBoundingClientRect().height ?? 0;
      const height = Math.ceil(a + b) + 24;
      if (height <= 24) return;
      node.style.setProperty("--coming-up-window", `${height}px`);
      node.style.setProperty("--coming-up-entry", `${Math.ceil(height / 2)}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(first.querySelector("article") ?? first);
    observer.observe(second.querySelector("article") ?? second);
    measure();
    return () => observer.disconnect();
  }, [limited, firstRowId, secondRowId]);
  return (
    <Card className="space-y-3">
      <h2 id={sectionId} className="flex scroll-mt-20 items-center gap-2 text-xl font-bold">
        {winter && <WinterIcon motif="workshopboard" className="size-8" />}
        {titleAction ? titleAction(title) : title}
      </h2>
      {!dates.length && (
        <p className="text-sm text-muted-foreground">
          {tr(lang, "No scheduled workdays this week.")}
        </p>
      )}
      {scrollTwo ? (
        <div
          className="robin-coming-up-list"
          data-schedule-list={sectionId}
          data-scroll-restoration-id={sectionId}
          data-scroll-two={limited || undefined}
          ref={list}
          tabIndex={limited ? 0 : undefined}
          aria-label={limited ? title : undefined}
        >
          {visible.map((row) => (
            <div
              key={row.id}
              data-week-schedule-date={row.date}
              data-schedule-row
              className="robin-coming-up-entry"
            >
              <article className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <strong className="block break-words">{row.title}</strong>
                  {row.client && <p className="break-words text-sm">{row.client}</p>}
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={row.date}>{formatWorkdayDate(row.date, lang)}</time>
                    {" · "}
                    {hasWorkdayHours(row.startTime, row.endTime)
                      ? formatWorkdayHours(row.startTime, row.endTime, lang)
                      : tr(lang, "Hours are incomplete.")}
                  </p>
                </div>
                {renderAction?.(row)}
              </article>
            </div>
          ))}
        </div>
      ) : (
        dates.map((date) => {
          const selected = date === selectedDate;
          const workdays = visible.filter((row) => row.date === date);
          return (
            <section
              key={date}
              data-week-schedule-date={date}
              data-selected-weekday={selected || undefined}
              className="space-y-2 border-t border-border pt-2 first:border-t-0"
            >
              <h3
                className={`rounded px-2 py-1 font-semibold ${selected ? "bg-primary text-primary-foreground" : ""}`}
                aria-current={selected ? "date" : undefined}
              >
                {new Date(date + "T12:00:00").toLocaleDateString(localeFor(lang), {
                  dateStyle: "full",
                })}
              </h3>
              {!workdays.length && (
                <p className="px-2 text-sm">{tr(lang, "No confirmed jobs for this date.")}</p>
              )}
              {workdays.map((workday, index) => (
                <div key={workday.id} className="space-y-1 px-2" data-schedule-row>
                  {renderRow ? (
                    renderRow(workday)
                  ) : (
                    <article className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <strong className="block break-words">{workday.title}</strong>
                        {workday.client && <p className="break-words text-sm">{workday.client}</p>}
                        <p className="text-sm text-muted-foreground">
                          <time dateTime={date}>{formatWorkdayDate(date, lang)}</time>
                          {" · "}
                          <span>
                            {hasWorkdayHours(workday.startTime, workday.endTime)
                              ? formatWorkdayHours(workday.startTime, workday.endTime, lang)
                              : tr(lang, "Hours are incomplete.")}
                          </span>
                        </p>
                      </div>
                      {workdays.findIndex((row) => row.jobId === workday.jobId) === index &&
                        renderAction?.(workday)}
                    </article>
                  )}
                </div>
              ))}
            </section>
          );
        })
      )}
    </Card>
  );
}
