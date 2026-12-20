import { UserRound, ScrollText } from "lucide-react";
import { councilMembers, councilPolicies, type Row } from "./model";
import styles from "./CouncilPolicies.module.css";

function Portrait({ member }: { member: Row }) {
  const src = member.data.image;
  return (
    <span className={styles.portrait}>
      {src && (
        <img
          key={src}
          src={src}
          loading="lazy"
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
        />
      )}
      <UserRound aria-hidden="true" size={30} />
    </span>
  );
}

export function PolicyPicker({
  rows,
  year,
  value = "",
  onChange,
}: {
  rows: Row[];
  year: number;
  value?: string;
  onChange: (value: string) => void;
}) {
  const members = councilMembers(rows, year);
  const ids = value.split(",").filter(Boolean);
  return (
    <fieldset className={styles.picker}>
      <legend>สมาชิกที่แสดงในนโยบาย</legend>
      <p>เลือกได้หลายคน รูปจะเรียงตามที่เลือก หากเว้นว่างระบบจะวนรูปตามเลขข้อ</p>
      <div className={styles.choices}>
        {members.map((member) => {
          const index = ids.indexOf(member.id);
          return (
            <button
              key={member.id}
              type="button"
              aria-pressed={index >= 0}
              onClick={() =>
                onChange(
                  (index >= 0
                    ? ids.filter((id) => id !== member.id)
                    : [...ids, member.id]
                  ).join(","),
                )
              }
            >
              <Portrait member={member} />
              <span>{member.data.title}</span>
              <b aria-hidden="true">{index >= 0 ? index + 1 : "+"}</b>
            </button>
          );
        })}
      </div>
      {!members.length && <p>ยังไม่มีสมาชิกสภาในทำเนียบปี {year}</p>}
      {ids.length > 0 && (
        <button
          type="button"
          className={styles.reset}
          onClick={() => onChange("")}
        >
          ล้างการเลือก ({ids.length})
        </button>
      )}
    </fieldset>
  );
}

function PolicyBody({ body }: { body: string }) {
  const parts = body
    .trim()
    .match(
      /^คำโปรย[ \t]*\r?\n([\s\S]+?)\r?\n[ \t]*คำอธิบาย[ \t]*\r?\n([\s\S]+)$/,
    );
  if (!parts) return <p className={styles.body}>{body}</p>;
  return (
    <div className={styles.body}>
      <p>{parts[1].trim()}</p>
      <details className={styles.details}>
        <summary>
          <span>อ่านรายละเอียด</span>
          <span>ย่อรายละเอียด</span>
        </summary>
        <p>{parts[2].trim()}</p>
      </details>
    </div>
  );
}

export default function CouncilPolicies({
  rows,
  year,
}: {
  rows: Row[];
  year: number;
}) {
  const slots = councilPolicies(rows, year);
  return (
    <section aria-label="นโยบายสภานักเรียน">
      <div className="pf-summary">
        <strong>{slots.length} นโยบาย</strong>
      </div>
      {!slots.length && (
        <div className={"panel pf-empty " + styles.empty} role="status">
          <ScrollText size={32} aria-hidden="true" />
          <h2>ยังไม่มีนโยบายเผยแพร่</h2>
          <p>เมื่อสภานักเรียนเผยแพร่นโยบายแล้ว คุณจะอ่านรายละเอียดได้ที่นี่</p>
        </div>
      )}
      <div className={styles.board}>
        {slots.map(({ number, people, policy }, idx) => (
          <article
            key={policy.id}
            className={styles.row}
            style={{ animationDelay: Math.min(idx, 5) * 70 + "ms" }}
          >
            {people.length > 0 && (
              <div className={styles.gallery} data-count={people.length}>
                {people.map((member) => (
                  <Portrait key={member.id} member={member} />
                ))}
              </div>
            )}
            <div className={styles.title}>
              <div className={styles.index}>
                นโยบายที่ {String(number).padStart(2, "0")}
              </div>
              <h2>{policy.data.title}</h2>
              {policy.data.date && (
                <time className="policy-year-date" dateTime={policy.data.date}>
                  {new Date(policy.data.date + "T00:00:00+07:00").toLocaleDateString("th-TH", {
                    timeZone:"Asia/Bangkok", day:"numeric", month:"long", year:"numeric"
                  })}
                </time>
              )}
            </div>
            {policy.data.body && <PolicyBody body={policy.data.body} />}
            {people.length > 0 && (
              <ul className={styles.names}>
                {people.map(({ id, data }) => (
                  <li key={id}>
                    <strong>{data.title}</strong>
                    {data.position && <span>{data.position}</span>}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
