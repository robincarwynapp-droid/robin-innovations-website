import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  arrangeWidgets,
  moveWidget,
  type DashboardLayout,
  type WidgetSpan,
} from "@/lib/dashboard-preferences";
import { tr, type Lang } from "@/lib/i18n";
import "./dashboard-layout.css";

export const dashboardWidgetClass =
  "relative flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-xl border-2 border-border bg-card p-3 text-center font-semibold text-card-foreground shadow-sm transition hover:-translate-y-0.5";

export type DashboardWidget = {
  id: string;
  title: string;
  defaultSpan: WidgetSpan | 3;
  content: ReactNode;
  section?: "lead" | "schedule";
};

export function DashboardSections({
  widgets,
  layout,
  save,
  lang,
  disabled = false,
}: {
  widgets: DashboardWidget[];
  layout?: DashboardLayout | null | undefined;
  save: (layout: DashboardLayout | null) => Promise<boolean>;
  lang: Lang;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState<DashboardLayout | null>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState<string>();
  const [dragging, setDragging] = useState<string>();
  const root = useRef<HTMLElement>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notice = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const interaction = useRef<
    | {
        id: string;
        pointer: number;
        x: number;
        y: number;
        moved: boolean;
        original: DashboardLayout | null;
        grabX?: number;
        grabY?: number;
        clientX?: number;
        clientY?: number;
        lastTarget?: string;
      }
    | undefined
  >(undefined);
  const blockClick = useRef(false);
  const pending = useRef(false);
  const lastTap = useRef<{ x: number; y: number; at: number } | undefined>(undefined);
  const editing = draft !== undefined;
  const visibleLayout = editing ? draft : layout;
  const ordered = arrangeWidgets(widgets, visibleLayout).map(({ widget }) => ({
    widget,
    span: widget.defaultSpan,
  }));
  const t = (label: string) => tr(lang, label);
  const editableOrder = () =>
    ordered.map(({ widget, span }) => ({
      id: widget.id,
      span: (span === 3 ? 4 : span) as WidgetSpan,
    }));
  const slotFor = useCallback(
    (id: string) =>
      [...(root.current?.querySelectorAll<HTMLElement>("[data-dashboard-slot]") ?? [])].find(
        (slot) => slot.dataset["dashboardSlot"] === id,
      ),
    [],
  );
  const positionDrag = useCallback(() => {
    const g = interaction.current;
    if (!g?.moved || g.clientX === undefined || g.clientY === undefined) return;
    const slot = slotFor(g.id);
    const bounds = root.current?.getBoundingClientRect();
    if (!slot || !bounds) return;
    const rect = slot.getBoundingClientRect();
    const left = Math.max(
      bounds.left,
      Math.min(bounds.right - rect.width, g.clientX - (g.grabX ?? 0)),
    );
    slot.style.setProperty("--dashboard-drag-x", left - rect.left + "px");
    slot.style.setProperty("--dashboard-drag-y", g.clientY - (g.grabY ?? 0) - rect.top + "px");
  }, [slotFor]);
  useLayoutEffect(positionDrag);
  useEffect(() => {
    if (!dragging) return;
    window.addEventListener("scroll", positionDrag, true);
    window.addEventListener("resize", positionDrag);
    return () => {
      window.removeEventListener("scroll", positionDrag, true);
      window.removeEventListener("resize", positionDrag);
    };
  }, [dragging, positionDrag]);
  const clearDrag = () => {
    const slot = interaction.current && slotFor(interaction.current.id);
    slot?.style.removeProperty("--dashboard-drag-x");
    slot?.style.removeProperty("--dashboard-drag-y");
    setDragging(undefined);
    setTarget(undefined);
  };
  const begin = () => {
    if (disabled) return;
    setMessage("");
    setDraft(layout ?? null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  useEffect(
    () => () => {
      clearTimeout(hold.current);
      clearTimeout(notice.current);
    },
    [],
  );
  const persist = async () => {
    if (!editing || pending.current || interaction.current || pointers.current.size) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      if (!(await save(draft))) throw Error();
      setDraft(undefined);
      setMessage("Saved");
      clearTimeout(notice.current);
      notice.current = setTimeout(() => setMessage(""), 2400);
    } catch {
      setMessage("Could not save your dashboard layout.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  const slotAt = (x: number, y: number, source: string) =>
    [...(root.current?.querySelectorAll<HTMLElement>("[data-dashboard-slot]") ?? [])].find(
      (slot) => {
        if (slot.dataset["dashboardSlot"] === source) return false;
        const r = slot.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      },
    )?.dataset["dashboardSlot"];
  const release = (pointer: number, cancelled = false) => {
    clearTimeout(hold.current);
    start.current = undefined;
    pointers.current.delete(pointer);
    const gesture = interaction.current;
    if (!gesture || gesture.pointer !== pointer) return;
    if (gesture.moved || cancelled) {
      blockClick.current = true;
      lastTap.current = undefined;
      if (cancelled) {
        pointers.current.clear();
        setDraft(gesture.original);
      }
    }
    clearDrag();
    interaction.current = undefined;
  };

  const render = ({ widget, span }: (typeof ordered)[number], index: number) => (
    <div
      key={widget.id}
      data-dashboard-slot={widget.id}
      data-dashboard-drop={target === widget.id || undefined}
      data-dashboard-dragging={dragging === widget.id || undefined}
      className="dashboard-slot"
      style={{ "--dashboard-span": span } as CSSProperties}
      tabIndex={editing ? 0 : undefined}
      aria-label={editing ? widget.title : undefined}
      aria-keyshortcuts={editing ? "ArrowUp ArrowDown" : undefined}
      onKeyDown={(event) => {
        if (!editing || saving) return;
        const adjacent = ordered[index + (event.key === "ArrowUp" ? -1 : 1)];
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          if (adjacent) setDraft(moveWidget(editableOrder(), widget.id, adjacent.widget.id));
        }
      }}
    >
      <div data-dashboard-content inert={editing || undefined}>
        {widget.content}
      </div>
    </div>
  );

  return (
    <section
      ref={root}
      tabIndex={-1}
      data-dashboard-sections
      data-dashboard-editing={editing || undefined}
      data-dashboard-custom={Boolean(visibleLayout) || undefined}
      className="space-y-3"
      onPointerDown={(event) => {
        if (disabled || saving || event.button !== 0 || !(event.target instanceof Element)) return;
        if (event.target.closest("[data-dashboard-restore]")) return;
        const id =
          event.target.closest<HTMLElement>("[data-dashboard-slot]")?.dataset["dashboardSlot"];
        if (!editing) {
          if (!id || start.current) return;
          blockClick.current = false;
          start.current = { x: event.clientX, y: event.clientY };
          hold.current = setTimeout(() => {
            blockClick.current = true;
            begin();
          }, 500);
          return;
        }
        if (!pointers.current.size) blockClick.current = false;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        event.currentTarget.setPointerCapture?.(event.pointerId);
        if (pointers.current.size > 1) {
          if (interaction.current) release(interaction.current.pointer, true);
          pointers.current.clear();
          blockClick.current = true;
          return;
        } else if (id) {
          const rect = slotFor(id)?.getBoundingClientRect();
          interaction.current = {
            id,
            pointer: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            moved: false,
            original: draft ?? null,
            grabX: event.clientX - (rect?.left ?? event.clientX),
            grabY: event.clientY - (rect?.top ?? event.clientY),
          };
        }
      }}
      onPointerMove={(event) => {
        if (
          start.current &&
          Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10
        ) {
          clearTimeout(hold.current);
          start.current = undefined;
        }
        const gesture = interaction.current;
        if (!editing || !gesture || !pointers.current.has(event.pointerId)) return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (
          event.pointerId === gesture.pointer &&
          (gesture.moved || Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 8)
        ) {
          gesture.moved = true;
          gesture.clientX = event.clientX;
          gesture.clientY = event.clientY;
          setDragging(gesture.id);
          positionDrag();
          const to = slotAt(event.clientX, event.clientY, gesture.id);
          setTarget(to && to !== gesture.id ? to : undefined);
          if (to && to !== gesture.id && to !== gesture.lastTarget) {
            gesture.lastTarget = to;
            setDraft((previous) => moveWidget(previous ?? editableOrder(), gesture.id, to));
          }
          if (event.clientY < 55) window.scrollBy(0, -12);
          else if (event.clientY > window.innerHeight - 55) window.scrollBy(0, 12);
        }
      }}
      onPointerUp={(event) => release(event.pointerId)}
      onPointerCancel={(event) => release(event.pointerId, true)}
      onLostPointerCapture={(event) => {
        if (pointers.current.has(event.pointerId)) release(event.pointerId, true);
      }}
      onPointerLeave={() => {
        if (!editing) {
          clearTimeout(hold.current);
          start.current = undefined;
        }
      }}
      onClickCapture={(event) => {
        if (blockClick.current) {
          blockClick.current = false;
          lastTap.current = undefined;
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (
          !editing ||
          event.detail === 0 ||
          (event.target instanceof Element && event.target.closest("[data-dashboard-restore]"))
        )
          return;
        if (event.target instanceof Element && event.target.closest("[data-dashboard-slot]")) {
          lastTap.current = undefined;
          return;
        }
        const at = performance.now();
        const last = lastTap.current;
        if (
          last &&
          at - last.at <= 420 &&
          Math.hypot(last.x - event.clientX, last.y - event.clientY) <= 32
        ) {
          lastTap.current = undefined;
          void persist();
        } else lastTap.current = { x: event.clientX, y: event.clientY, at };
      }}
      onKeyDown={(event) => {
        if (!editing || saving || event.target instanceof HTMLButtonElement) return;
        if (event.key === "Escape") {
          event.preventDefault();
          clearDrag();
          interaction.current = undefined;
          pointers.current.clear();
          setDraft(undefined);
          setMessage("");
        } else if (event.key === "Enter") {
          event.preventDefault();
          void persist();
        }
      }}
      onContextMenu={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-dashboard-slot]"))
          event.preventDefault();
      }}
    >
      {editing ? (
        <button
          type="button"
          key="restore"
          data-dashboard-restore
          className="dashboard-restore"
          disabled={saving}
          onClick={() => setDraft(null)}
        >
          {t("Restore default")}
        </button>
      ) : (
        !disabled && (
          <button
            type="button"
            key="customize"
            className="dashboard-keyboard-edit sr-only focus-visible:not-sr-only"
            onClick={begin}
          >
            {t("Customize dashboard")}
          </button>
        )
      )}
      {editing && (
        <div className="min-h-11 text-sm text-center" data-dashboard-finish-area>
          {t("Double-tap here to save")}
        </div>
      )}
      {message && (
        <p role={message === "Saved" ? "status" : "alert"} className="text-sm">
          {t(message)}
        </p>
      )}
      {editing || visibleLayout ? (
        <div data-dashboard-grid className="dashboard-grid">
          {ordered.map(render)}
        </div>
      ) : (
        (["lead", undefined, "schedule"] as const).map((section) => {
          const entries = ordered.filter(({ widget }) => widget.section === section);
          return (
            entries.length > 0 && (
              <div
                key={section ?? "tiles"}
                data-dashboard-grid={section === undefined || undefined}
                className="dashboard-grid"
              >
                {entries.map((entry) => render(entry, ordered.indexOf(entry)))}
              </div>
            )
          );
        })
      )}
    </section>
  );
}
