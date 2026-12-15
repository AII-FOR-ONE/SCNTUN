"use client";
import { ArrowUpRight } from "lucide-react";
import { useState, useEffect } from "react";
import type { Row } from "./model";
type Discovery = { rows: Row[]; times: Record<string, number> };
let cached: Discovery | undefined,
  deadline = 0,
  loading: Promise<Discovery> | undefined;
function load() {
  if (cached && Date.now() < deadline) return Promise.resolve(cached);
  return (loading ||= fetch("/api/discover", {
    credentials: "omit",
    signal: AbortSignal.timeout(13000),
  })
    .then(async (response) => {
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!Array.isArray(data.rows) || !data.times) throw Error();
      cached = data;
      deadline = Date.now() + 300000;
      return data;
    })
    .finally(() => {
      loading = undefined;
    }));
}
export function useDiscovery(route: string) {
  const [data, set] = useState<Discovery | undefined>(cached);
  useEffect(() => {
    if (!["", "calendar", "policies/portfolio-camp"].includes(route)) return;
    let active = true;
    function update() {
      load()
        .then((d) => {
          if (active) set(d);
        })
        .catch(() => {
          if (active) set(cached || { rows: [], times: {} });
        });
    }
    update();
    const timer = setInterval(update, 900000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [route]);
  return data;
}
export function Sources({ times }: { times?: Discovery["times"] }) {
  return (
    <section className="feed-note panel">
      <div>
        <b>ค่ายและการแข่งขันสำหรับนักเรียน</b>
        <p>
          รายการจากสภาและข่าวที่ดึงอัตโนมัติทุกชั่วโมง ตรวจคุณสมบัติ ค่าใช้จ่าย
          และกำหนดการกับผู้จัดก่อนสมัคร
        </p>
      </div>
      <div>
        {[
          ["CAMPHUB", "https://www.camphub.in.th/"],
          ["Contest Thailand", "https://contest-thailand.com/"],
          ["สสวท.","https://www.ipst.ac.th/"],["สอวน.","https://www.posn.or.th/"],["NECTEC","https://www.nectec.or.th/"],
        ].map(([source, url]) => (
          <a href={url} key={source} target="_blank" rel="noopener noreferrer">
            {source}{" "}
            <ArrowUpRight aria-hidden="true" className="inline" size={16} />
            <small>
              {!times
                ? "กำลังอัปเดต…"
                : !times[source]
                  ? "เชื่อมต่อไม่ได้"
                  : "อัปเดต " +
                    new Date(times[source]).toLocaleString("th-TH", {
                      timeZone: "Asia/Bangkok",
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
            </small>
          </a>
        ))}
      </div>
    </section>
  );
}
