"use client";
import * as React from "react";

type Note = { title: string; busy: boolean };
const Desk = React.createContext<
  ((key: string, note: Note | null) => void) | null
>(null);

// Drafts stay in the form, scoped to this signed-in panel. Never cache them on disk.
export function useEditing(
  kind: string,
  data: Record<string, unknown> | null,
  busy: boolean,
) {
  const report = React.useContext(Desk);
  const [original, reset] = React.useState(() => JSON.stringify(data));
  const dirty = !!data && JSON.stringify(data) !== original;
  const title = String(data?.title || "รายการใหม่").slice(0, 60);
  React.useLayoutEffect(() => {
    report?.(kind, dirty || busy ? { title, busy } : null);
  }, [report, kind, dirty, title, busy]);
  return {
    mark: (next: unknown) => reset(JSON.stringify(next)),
    canLeave: () =>
      !busy && (!dirty || confirm("ยังไม่ได้บันทึก ต้องการทิ้งการแก้ไขรายการนี้หรือไม่?")),
  };
}

export function PencilLabel() {
  return (
    <span className="record-pencil">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m15 5 4 4M4 20l4.6-1L21 6.6a2.8 2.8 0 0 0-4-4L4.9 15.1 4 20Z" />
      </svg>
      แก้ไข
    </span>
  );
}

export function DraftDesk({
  active,
  choose,
  labels,
  editable,
  render,
}: {
  active: string;
  choose: (key: string) => void;
  labels: Record<string, string>;
  editable: Record<string, string>;
  render: (key: string) => React.ReactNode;
}) {
  const [notes, setNotes] = React.useState<Record<string, Note>>({});
  const forms = React.useRef(new Map<string, HTMLDivElement>());
  const report = React.useCallback((key: string, note: Note | null) => {
    setNotes((old) => {
      if (!note && !old[key]) return old;
      const next = { ...old };
      if (note) next[key] = note;
      else delete next[key];
      return next;
    });
  }, []);
  const keys = Object.keys(notes);
  const pending = keys.length > 0;
  React.useEffect(() => {
    if (!pending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function guard(event: MouseEvent) {
      const link = (event.target as Element)?.closest?.(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (
        !link ||
        link.target === "_blank" ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        link.hasAttribute("download")
      )
        return;
      if (link.pathname === location.pathname && link.hash) return;
      if (!confirm("ยังมีรายการที่ไม่ได้บันทึก ออกจากแผงผู้ดูแลและทิ้งการแก้ไขหรือไม่?")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guard, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guard, true);
    };
  }, [pending]);
  function submit(key: string) {
    const form = forms.current.get(key)?.querySelector("form");
    if (!form || notes[key].busy) return;
    const invalid =
      form.querySelector(":invalid:not(fieldset)") ||
      form.querySelector(".save-bar .btn:disabled");
    if (invalid) {
      choose(key);
      requestAnimationFrame(() => {
        if (invalid.matches(":invalid")) form.requestSubmit();
        else invalid.scrollIntoView({ block: "center" });
      });
      return;
    }
    form.requestSubmit();
  }
  return (
    <Desk.Provider value={report}>
      {pending && (
        <div role="region" className="drafts" aria-label="รายการที่ยังไม่บันทึก">
          <strong>ยังไม่ได้บันทึก ({keys.length})</strong>
          {keys.map((key) => (
            <div key={key}>
              <button type="button" onClick={() => choose(key)}>
                {labels[key]} · {notes[key].title}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => submit(key)}
                disabled={notes[key].busy}
                aria-label={"บันทึกเฉพาะ " + labels[key]}
              >
                {notes[key].busy ? "กำลังทำงาน…" : "บันทึก"}
              </button>
            </div>
          ))}
        </div>
      )}
      {[...new Set([...keys, active])]
        .filter((key) => editable[key] || key === "pledge")
        .map((key) => (
          <div
            key={key}
            className="desk-form"
            hidden={key !== active}
            ref={(node) => {
              if (node) forms.current.set(key, node);
              else forms.current.delete(key);
            }}
          >
            {render(key)}
          </div>
        ))}
    </Desk.Provider>
  );
}
