"use client";
import { SchoolSkyline } from "./school-skyline";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Box,
  Building2,
  ChevronRight,
  Clock,
  Compass,
  Droplets,
  Landmark,
  Hand,
  Waves,
  ScanFace,
  DoorOpen,
  Expand,
  FileText,
  Route,
  Bus,
  House,
  Trees,
  CarFront,
  Shield,
  Flag,
  Footprints,
  Goal,
  Layers,
  List,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Tags,
  Rotate3D,
  RotateCcw,
  RotateCw,
  Search,
  Shrink,
  Store,
  Volleyball,
  X,
} from "lucide-react";
import {
  accessView,
  floorInfo,
  levels,
  directory,
  matchesRoom,
  numbers,
  places,
  rooms,
  type Room,
  type View,
} from "./campus";
import type { SceneController } from "./campus-scene";

const icons = [
  Compass,
  Building2,
  Building2,
  Building2,
  Goal,
  Volleyball,
  DoorOpen,
  Store,
  Flag,
  Volleyball,
  Flag,
  Building2,
  Route,
  Shield,
  Bus,
  Trees,
  House,
  CarFront,
  Route,
  Route,
  Clock,
  House,
  Droplets,
  DoorOpen,
  Trees,
  Landmark,
  Waves,
  Store,
  Footprints,
  ScanFace,
];
const placeOrder = [
  0,
  accessView,
  28,
  ...places.map((_, i) => i).filter((i) => i !== 0 && i !== accessView && i !== 28),
];
const home = { place: 0, floor: 0 };
function PlanLevel({
  room,
  place,
  floor,
  choose,
}: {
  room?: Room;
  place: number;
  floor: number;
  choose: (r: Room) => void;
}) {
  const [x, y, w, h] = floorInfo(place, floor).crop;
  const selected = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = selected.current,
      frame = box.current;
    if (frame) {
      frame.scrollLeft = el
        ? el.offsetLeft + el.offsetWidth / 2 - frame.clientWidth / 2
        : 0;
      frame.scrollTop = el
        ? el.offsetTop + el.offsetHeight / 2 - frame.clientHeight / 2
        : 0;
    }
  }, [room, floor, place]);
  return (
    <div className="cm-scroll" ref={box}>
      <div
        style={{ aspectRatio: w + "/" + h, minWidth: w * 0.96 }}
        className="cm-plan"
      >
        <img
          alt={"ผังอาคาร " + place + " ชั้น " + floor}
          src={"/floor-" + place + floor + ".png"}
        />
        {rooms
          .filter((r) => r.building === place && r.floor === floor)
          .map((r) => (
            <button
              key={r.id}
              ref={room === r ? selected : null}
              aria-label={r.title}
              title={r.title}
              aria-pressed={r === room}
              style={{
                left: ((r.x - x) / w) * 100 + "%",
                top: ((r.y - y) / h) * 100 + "%",
                width: (r.w / w) * 100 + "%",
                height: (r.h / h) * 100 + "%",
              }}
              onClick={() => choose(r)}
            >
              {(r.retired || r.name.startsWith("ลิฟต์")) && (
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "grid",
                    placeItems: "center",
                    background: room === r ? "#087768" : "#e2f4f2",
                    color: room === r ? "white" : "#143444",
                    writingMode: r.retired ? "horizontal-tb" : "vertical-rl",
                    transform: r.retired ? "none" : "rotate(180deg)",
                    fontSize: 11,
                    lineHeight: 1,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.retired ? r.code : r.name}
                </span>
              )}
            </button>
          ))}
      </div>
    </div>
  );
}
export function ReferenceSchoolMap() {
  const [view, setView] = useState<View>(home),
    [q, setQ] = useState(""),
    [open, show] = useState(false),
    [full, expand] = useState(false),
    [plan, flat] = useState(false),
    [status, load] = useState("loading"),
    [index, setIndex] = useState(0);
  const [perspective, setPerspective] = useState<"map" | "ground" | "above">("map");
  const [tags, showTags] = useState(true);
  const [pan, setPan] = useState(true);
  const [street, eye] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    labels = useRef<HTMLDivElement>(null),
    scene = useRef<SceneController | null>(null),
    search = useRef<HTMLInputElement>(null),
    results = useRef<HTMLDivElement>(null);
  const { place, floor, room } = view,
    b = levels[place] ? place : 1;
  const noGL = status === "failed",
    paper = plan || (noGL && !!floor);
  const poster = place === accessView ? "/campus-access-" : "/campus-";
  const currentFloor = rooms.filter(
    (r) => r.building === place && r.floor === floor,
  );
  const query = numbers(q.trim()),
    choices = directory
      .filter((r) => matchesRoom(r, query))
      .sort((a, b) => Number(b.code === query) - Number(a.code === query));
  const term = query.toLowerCase().replace(/\s+/g, "");
  const landmarks = placeOrder
    .map((i) => ({ i, title: places[i].title }))
    .filter(
      (p) =>
        p.i &&
        (p.title.toLowerCase().replace(/\s+/g, "").includes(term) ||
          places[p.i].aliases
            ?.toLowerCase()
            .replace(/\s+/g, "")
            .includes(term) ||
          (p.i === 7 && /^(7([- ]?eleven)?|7\/11|เซเว|seven)$/i.test(query)) ||
          (p.i === 6 && /^(ทางเข้า|หน้าโรงเรียน)$/.test(query))),
    );
  const hits = [
    ...landmarks.map((p) => ({
      label: p.title,
      sub: p.i <= 3 ? levels[p.i] + " ชั้น" : "จุดสังเกต",
      place: p.i,
      room: undefined as Room | undefined,
    })),
    ...choices.map((r) => ({
      label: r.title,
      sub: r.where,
      place: r.building,
      room: r,
    })),
  ];
  function change(next: View, keep = false) {
    setView(next);
    eye(false);
    if (!next.floor) flat(false);
    if (!keep) {
      show(false);
      setQ(next.room?.code || next.room?.name || "");
      search.current?.blur();
    }
    history.replaceState(
      history.state,
      "",
      location.pathname +
        location.search +
        (next.room
          ? "#room-" + next.room.id
          : next.place
            ? "#place-" + next.place
            : ""),
    );
  }
  function pick(r: Room, keep = false) {
    change({ place: r.building, floor: r.floor, room: r }, keep);
  }
  function visit(n: number, r?: Room) {
    if (r) return pick(r);
    change({ place: n, floor: n > 0 && n <= 3 && paper ? 1 : 0 });
  }
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    if (!row) return;
    function reveal(row: HTMLDivElement) {
      const item = row.children[placeOrder.indexOf(place)] as HTMLElement;
      if (
        item.offsetLeft + item.offsetWidth > row.scrollLeft + row.clientWidth ||
        item.offsetLeft < row.scrollLeft
      )
        row.scrollLeft =
          item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
    }
    reveal(row);
    const observer = new ResizeObserver(() => reveal(row));
    observer.observe(row);
    return () => observer.disconnect();
  }, [place]);
  const latest = useRef(view);
  latest.current = view;
  useEffect(() => {
    function restore() {
      const focus = Number(location.hash.match(/^#place-(\d+)$/)?.[1]);
      if (places[focus]) {
        setView({ place: focus, floor: 0 });
        setQ("");
        flat(false);
        return;
      }
      const key = location.hash.replace(/^#room-/, "");
      const r =
        directory.find((a) => a.id === key) ||
        rooms.find((a) => a.code && a.code === key && key !== "2502");
      if (r) {
        setView({ place: r.building, floor: r.floor, room: r });
        setQ(r.code || r.name);
      }
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  useEffect(() => {
    let gone = false;
    const failed = () => {
      if (!gone) load("failed");
    };
    import("./campus-scene")
      .then(({ createCampus }) => {
        if (gone || !canvas.current || !labels.current) return;
        scene.current = createCampus(
          canvas.current,
          labels.current,
          visit,
          failed,
          setPerspective,
        );
        scene.current.select(latest.current, true);
        load("ready");
      })
      .catch(failed);
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    if (paper) return;
    scene.current?.select(view);
    if (street) scene.current?.go("street");
  }, [view, street, paper]);
  useEffect(() => {
    scene.current?.setPan(pan);
  }, [pan, status]);
  useEffect(() => {
    if (!full) return;
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [full]);
  useEffect(() => {
    if (open)
      results.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, open]);
  function useHit(i: number) {
    const hit = hits[i];
    if (hit) visit(hit.place, hit.room);
  }
  function togglePlan() {
    if (!paper && !floor) change({ place: b, floor: 1 });
    flat(!paper);
  }
  function atGate() {
    if (street) {
      visit(0);
      return;
    }
    change({ place: 6, floor: 0 });
    eye(true);
  }
  return (
    <section
      className={"cm" + (full ? " cm-full" : "")}
      aria-label="แผนที่โรงเรียน"
    >
      <div className="cm-head">
        <div className="cm-intro">
          <a href="/policies">
            บริการนักเรียน <ChevronRight size={14} /> แผนที่โรงเรียน
          </a>
          <h1>โรงเรียนในฝัน</h1>
          {!full && <SchoolSkyline />}
        </div>
        <div
          className="cm-search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) show(false);
          }}
        >
          <Search size={21} />
          <input
            ref={search}
            role="combobox"
            aria-expanded={open}
            aria-controls="cm-results"
            aria-autocomplete="list"
            aria-activedescendant={
              open && hits[index] ? "hit-" + index : undefined
            }
            aria-label="ค้นหาห้อง"
            placeholder="เลขห้อง ชั้นเรียน หรือสถานที่"
            value={q}
            enterKeyHint="search"
            onFocus={(e) => {
              e.target.select();
              setIndex(0);
              show(true);
            }}
            onChange={(e) => {
              const value = e.target.value;
              setQ(value);
              setIndex(0);
              const exact = rooms.filter(
                (r) =>
                  r.code &&
                  r.code === numbers(value.trim()).replace(/^ห้อง\s*/, ""),
              );
              if (exact.length === 1) {
                pick(exact[0], true);
                show(false);
              } else {
                show(true);
                if (room) change(home, true);
              }
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape") {
                show(false);
                e.stopPropagation();
              }
              if (e.key === "Enter") {
                e.preventDefault();
                useHit(index);
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                show(true);
                setIndex(
                  Math.max(
                    0,
                    Math.min(
                      hits.length - 1,
                      index + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
                );
              }
            }}
          />
          {q && (
            <button aria-label="ล้างการค้นหา" onClick={() => visit(0)}>
              <X size={18} />
            </button>
          )}
          {open && (
            <div
              ref={results}
              id="cm-results"
              role="listbox"
              className="cm-hits"
            >
              {hits.map((hit, i) => (
                <button
                  role="option"
                  key={i}
                  id={"hit-" + i}
                  aria-selected={index === i}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => useHit(i)}
                >
                  <span>{hit.label}</span>
                  <small>{hit.sub}</small>
                </button>
              ))}
              {!hits.length && (
                <p>ไม่พบห้อง ลองใช้เลข 4 หลัก หรือพิมพ์ชื่อสั้น ๆ เช่น คอม</p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="cm-atlas">
        <div className="cm-navigation">
          <div className="cm-places" ref={strip}>
            {placeOrder.map((i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  aria-pressed={place === i}
                  onClick={() => visit(i)}
                >
                  <Icon size={16} />
                  {places[i].title}
                </button>
              );
            })}
          </div>
          <label className="cm-picker" title="สถานที่ทั้งหมด">
            <List size={20} aria-hidden="true" />
            <select
              aria-label="สถานที่ทั้งหมด"
              value={place}
              onChange={(event) => visit(Number(event.target.value))}
            >
              {placeOrder.map((i) => (
                <option key={i} value={i}>{places[i].title}</option>
              ))}
            </select>
          </label>
        </div>
        <div
          className={"cm-stage" + (street ? " cm-eye" : "")}
          data-mode={paper ? "paper" : status}
        >
          <canvas
            style={paper ? { display: "none" } : undefined}
            ref={canvas}
            tabIndex={status === "ready" ? 0 : -1}
            aria-label={pan
              ? "แผนที่โรงเรียน ลากหรือใช้ปุ่มลูกศรเพื่อเลื่อน จีบเพื่อซูม"
              : "แผนที่โรงเรียน ลากเพื่อหมุน ใช้ปุ่มลูกศรเพื่อเลื่อน จีบเพื่อซูม"}
          />
          <div
            ref={labels}
            className="cm-labels"
            style={tags ? undefined : { display: "none" }}
          >
            {places.map((p, i) => {
              const Icon = icons[i];
              return (
                i > 0 && (
                  <button key={i} data-place={i} onClick={() => visit(i)}>
                    <Icon size={15} />
                    {p.title}
                  </button>
                )
              );
            })}
          </div>
          {paper ? (
            <PlanLevel {...view} choose={pick} />
          ) : (
            status !== "ready" && (
              <div className="cm-poster">
                <picture>
                  <source
                    media="(max-width:740px) and (orientation:portrait)"
                    srcSet={poster + "tall.jpg?v=campus7"}
                  />
                  <img
                    src={poster + "wide.jpg?v=campus7"}
                    alt={
                      place === accessView
                        ? "แนวถนนผ่านประตูโรงเรียนและลานวนรถ"
                        : "ภาพรวมโรงเรียนจากโมเดล 3D"
                    }
                  />
                </picture>
                <span>
                  {noGL
                    ? "โหมดภาพนิ่ง · เลือกอาคารและชั้นเพื่อดูผังห้อง"
                    : "กำลังเปิดแผนที่ 3D…"}
                </span>
              </div>
            )
          )}
          <div className="cm-switch">
            {!noGL && (
              <button
                aria-pressed={!paper}
                onClick={() => {
                  if (paper) flat(false);
                  else {
                    eye(false);
                    scene.current?.go("reset");
                  }
                }}
              >
                <Box size={17} />
                3D
              </button>
            )}
            <button
              aria-pressed={paper}
              disabled={paper && noGL}
              onClick={togglePlan}
            >
              <Layers size={17} />
              ผังชั้น
            </button>
          </div>
          <button
            className="cm-expand"
            title={full ? "ออกจากเต็มจอ" : "เต็มจอ"}
            aria-label={full ? "ออกจากเต็มจอ" : "เต็มจอ"}
            onClick={() => expand(!full)}
          >
            {full ? <Shrink /> : <Expand />}
          </button>
          {!paper && !noGL && (
            <>
              <div className="cm-tools">
                <button
                  title="ลากเพื่อเลื่อนแผนที่"
                  aria-label="เลื่อนแผนที่ด้วยนิ้วเดียว"
                  aria-pressed={pan}
                  onClick={() => setPan(true)}
                >
                  <Hand size={18} />
                </button>
                <button
                  title="ลากเพื่อหมุนแผนที่"
                  aria-label="หมุนแผนที่ด้วยนิ้วเดียว"
                  aria-pressed={!pan}
                  onClick={() => setPan(false)}
                >
                  <Rotate3D size={18} />
                </button>
                {(
                  [
                    ["in", "ซูมเข้า", Plus],
                    ["out", "ซูมออก", Minus],
                    ["left", "หมุนซ้าย", RotateCcw],
                    ["right", "หมุนขวา", RotateCw],
                    ["top", "มองจากด้านบน", Compass],
                    ["reset", "จัดมุมกล้องใหม่", LocateFixed],
                  ] as const
                ).map(([id, title, Icon]) => (
                  <button
                    key={id}
                    title={title}
                    aria-label={title}
                    onClick={() => {
                      if (id === "reset" || id === "top") eye(false);
                      scene.current?.go(id);
                    }}
                  >
                    <Icon size={18} />
                  </button>
                ))}
              </div>
              {!floor && !street && place !== 5 && perspective !== "ground" && (
                <button
                  className="cm-tags"
                  aria-label="ป้ายสถานที่"
                  title="ป้ายสถานที่"
                  aria-pressed={tags}
                  onClick={() => showTags(!tags)}
                >
                  <Tags size={18} />
                </button>
              )}
              {perspective === "map" ? (
                <button className="cm-walk" onClick={atGate}>
                  <Footprints size={17} />
                  {street ? "กลับมุมสูง" : "มุมหน้าประตู"}
                </button>
              ) : (
                <button className="cm-walk" onClick={() => scene.current?.go(perspective === "ground" ? "top" : "reset")}>
                  {perspective === "ground" ? <Compass size={17} /> : <Footprints size={17} />}
                  {perspective === "ground" ? "ดูจากมุมสูง" : "มุมระดับสายตา"}
                </button>
              )}
            </>
          )}
          {levels[place] > 0 && (
            <div className="cm-levels" aria-label="เลือกชั้น">
              {!paper && (
                <button
                  aria-pressed={!floor}
                  onClick={() => change({ place, floor: 0 })}
                >
                  รวม
                </button>
              )}
              {Array.from({ length: levels[place] }, (_, i) => (
                <button
                  key={i}
                  aria-label={"ชั้น " + (i + 1)}
                  aria-pressed={floor === i + 1}
                  onClick={() => change({ place, floor: i + 1 })}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="cm-info" role="status">
          <MapPin size={22} />
          <div>
            <strong>
              {room ? room.title : places[place].title}
              {floor && !room ? " · ชั้น " + floor : ""}
            </strong>
            <span>
              {room
                ? room.where +
                  (room.code === "2502" ? " · ผังระบุเลขนี้ทั้งชั้น 5 และ 6" : "")
                : places[place].hint
                  ? places[place].hint
                  : place === 7
                    ? "ตำแหน่งโดยประมาณ อิงจากภาพทางเข้า"
                    : floor
                      ? "แตะห้องในผังหรือเลือกจากรายการด้านล่าง"
                      : levels[place]
                        ? [
                            "",
                            "ตรงข้ามประตู รอบลานหน้าเสาธง",
                            "ฝั่งขวาเมื่อมองจากประตู · ตึกขาวคาดชมพูใกล้บ้านไม้ AI",
                            "ฝั่งซ้ายเมื่อมองจากประตู · ติดสนามกีฬาในร่ม",
                          ][place] + " · เลือกชั้นเพื่อดูห้อง"
                        : noGL
                          ? "เลือกอาคารเพื่อดูผังชั้น"
                          : paper
                            ? "เลือกห้องบนผัง"
                            : pan
                              ? "ลากเพื่อเลื่อนทุกทิศทาง · จีบเพื่อซูม"
                              : "ลากเพื่อหมุน · แตะรูปมือเพื่อเลื่อน"}
            </span>
          </div>
          {!noGL && [6, 13, 28, 29].includes(place) && (
            <button onClick={() => visit(place === 28 ? 29 : 28)}>
              {place === 28 ? "จุดสแกนหน้า" : "ดูทางเดิน"}
              <ChevronRight size={15} />
            </button>
          )}
          {room && floor > 0 && !noGL && (
            <button onClick={togglePlan}>
              {paper ? "ดูใน 3D" : "ดูผังชั้น"}
              <ChevronRight size={15} />
            </button>
          )}
          {place > 0 && (
            <button onClick={() => visit(0)} aria-label="กลับไปดูทั้งโรงเรียน">
              <X size={18} />
            </button>
          )}
        </div>
      </div>
      {floor > 0 && !full && (
        <div className="cm-directory">
          <h2>
            อาคาร {place} ชั้น {floor}
          </h2>
          <div>
            {currentFloor.map((r) => (
              <button
                key={r.id}
                aria-pressed={r === room}
                onClick={() => {
                  pick(r);
                  canvas.current?.parentElement?.scrollIntoView({
                    block: "center",
                  });
                }}
              >
                {r.title}
              </button>
            ))}
          </div>
        </div>
      )}
      {!full && (
        <div className="cm-source">
          <div className="cm-programs">
            <a href="https://anyflip.com/nsybc/kbgk/basic" target="_blank" rel="noreferrer">
              หลักสูตรตามคู่มือนักเรียน 2569 <ArrowUpRight size={15} />
            </a>
            <span>EP 1–3 · Gifted 4–5 · ปกติ 6 ขึ้นไป</span>
          </div>
          <span className="cm-note">
            ผังภาคเรียนที่ 2/2565 · หมายเลขและการใช้ห้องอาจเปลี่ยนไป
            โมเดลแสดงตำแหน่งโดยประมาณ
          </span>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            อ้างอิงแนวถนน © OpenStreetMap contributors
          </a>
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "/ntun-2565.pdf#page=" +
              (place === 2 ? 8 : place === 3 ? 9 : floor || 1)
            }
          >
            <FileText size={16} /> ผังต้นฉบับ PDF <ArrowUpRight size={15} />
          </a>
        </div>
      )}
    </section>
  );
}
