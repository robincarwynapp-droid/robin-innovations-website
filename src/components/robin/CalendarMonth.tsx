import { localeFor, tr, type Lang } from "@/lib/i18n";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function CalendarMonth({
  month,
  selected,
  lang,
  count,
  onSelect,
  onMonth,
  onDisplayMonth,
  today,
  onToday,
}: {
  month: Date;
  selected: string;
  lang: Lang;
  count: (date: string) => number;
  onSelect: (date: string) => void;
  onMonth: (offset: number) => void;
  onDisplayMonth: (month: Date) => void;
  today: string;
  onToday: () => void;
}) {
  const year = month.getFullYear();
  const mm = month.getMonth();
  const currentYear = new Date().getFullYear();
  const firstYear = Math.min(currentYear - 100, year - 1);
  const lastYear = Math.max(currentYear + 100, year + 1);
  const first = new Date(year, mm, 1).getDay();
  const days = new Date(year, mm + 1, 0).getDate();
  return (
    <div className="appointment-month">
      <div
        data-calendar-heading
        data-calendar-toolbar
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2"
      >
        <button
          type="button"
          aria-label={tr(lang, "Previous month")}
          data-repeatable-press
          className="grid size-11 place-items-center"
          onClick={() => onMonth(-1)}
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        <h3
          className="flex min-w-0 flex-wrap items-center justify-center gap-x-1 self-center font-serif text-[21px] font-semibold"
          aria-label={month.toLocaleDateString(localeFor(lang), {
            month: "long",
            year: "numeric",
          })}
        >
          <select disabled
            aria-label={tr(lang, "Calendar month")}
            className="min-h-11 max-w-full bg-transparent text-inherit"
            value={mm}
            onChange={(event) =>
              onDisplayMonth(new Date(year, Number(event.currentTarget.value), 1))
            }
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index} value={index}>
                {new Date(2024, index, 1).toLocaleDateString(localeFor(lang), { month: "long" })}
              </option>
            ))}
          </select>
          <select disabled
            aria-label={tr(lang, "Calendar year")}
            className="min-h-11 max-w-full bg-transparent text-inherit"
            value={year}
            onChange={(event) => onDisplayMonth(new Date(Number(event.currentTarget.value), mm, 1))}
          >
            {Array.from({ length: lastYear - firstYear + 1 }, (_, index) => (
              <option key={firstYear + index}>{firstYear + index}</option>
            ))}
          </select>
        </h3>
        <button
          type="button"
          aria-label={tr(lang, "Next month")}
          data-repeatable-press
          className="grid size-11 place-items-center"
          onClick={() => onMonth(1)}
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      <div data-calendar-grid className="grid grid-cols-7 text-center text-sm">
        {Array.from({ length: 7 }, (_, index) => (
          <span className="py-2.5 text-[11px] font-medium" key={index}>
            {new Date(2024, 0, 7 + index).toLocaleDateString(localeFor(lang), { weekday: "short" })}
          </span>
        ))}
        {Array.from({ length: first }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const date = `${year}-${String(mm + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const jobCount = count(date);
          const active = selected === date;
          return (
            <button
              type="button"
              key={date}
              data-calendar-day
              data-work-calendar-day={date}
              data-has-jobs={jobCount > 0 || undefined}
              data-has-work={jobCount > 0 || undefined}
              aria-pressed={active}
              onClick={() => onSelect(date)}
              aria-label={`${new Date(date + "T12:00:00").toLocaleDateString(localeFor(lang), { dateStyle: "full" })}${jobCount > 0 ? ` · ${jobCount} ${tr(lang, "scheduled jobs")}` : ""}`}
              className={`appointment-day ${date === today ? "font-bold underline underline-offset-[3px]" : ""}`}
            >
              <span>{day}</span>
              {jobCount > 0 && (
                <span
                  aria-hidden="true"
                  className="mt-[3px] size-[5px] rounded-full bg-[#96382e]"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-[5px] flex items-center justify-between text-xs">
        <button type="button" className="min-h-11 underline" onClick={onToday}>
          {tr(lang, "Today")}
        </button>
        <span aria-hidden="true">• {tr(lang, "Scheduled work")}</span>
      </div>
    </div>
  );
}
