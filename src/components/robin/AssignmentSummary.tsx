import { assignmentWorkSessions, type AssignmentWorkSession } from "@/lib/assignment-history";
import { tr, type Lang } from "@/lib/i18n";
import { formatWorkdayDate, formatWorkdayHours } from "@/lib/workday-format";

export function AssignmentSchedule({
  address,
  sessions,
  lang,
  selectedDate,
}: {
  address?: string | undefined;
  sessions: readonly AssignmentWorkSession[];
  lang: Lang;
  selectedDate?: string | undefined;
}) {
  const days = assignmentWorkSessions(sessions);
  return (
    <span className="block break-words font-bold" data-assignment-schedule>
      {days.length === 0 && <span className="block">{tr(lang, "None")}</span>}
      {days.map(({ date, startTime, endTime }, index) => (
        <span
          className={`flex flex-wrap gap-x-2 ${date === selectedDate ? "rounded bg-muted px-1" : ""}`}
          aria-current={date === selectedDate ? "date" : undefined}
          key={`${date}-${startTime}-${index}`}
        >
          <span>{formatWorkdayDate(date, lang)}</span>
          <span aria-hidden="true">|</span>
          <span>{formatWorkdayHours(startTime, endTime, lang)}</span>
        </span>
      ))}
      {address?.trim() && <span className="block">{address}</span>}
    </span>
  );
}
