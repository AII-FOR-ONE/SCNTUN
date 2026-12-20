import { UserRound } from "lucide-react";
import { councilPolicies, type Row } from "./model";
import styles from "./CouncilPolicies.module.css";

export default function CouncilPolicies({
  rows,
  year,
}: {
  rows: Row[];
  year: number;
}) {
  const slots = councilPolicies(rows, year);
  return (
    <section className={styles.board} aria-label="นโยบายสภานักเรียน">
      <div className={styles.year}>สภานักเรียน · ปีการศึกษา {year}</div>
      {!slots.length && <p>รอประกาศนโยบายประจำปีการศึกษา {year}</p>}
      {slots.map(({ number, member, policy }) => {
        const person = member?.data;
        const entry = policy?.data;
        return (
          <article key={number} className={styles.row}>
            <div className={styles.portrait}>
              <UserRound aria-hidden="true" size={56} />
              {person?.image && (
                <img
                  key={person.image}
                  src={person.image}
                  loading={number <= 2 ? "eager" : "lazy"}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
              )}
            </div>
            <div className={styles.text}>
              <div className={styles.index}>
                นโยบายที่ {String(number).padStart(2, "0")}
              </div>
              <h2>{entry?.title || "รอประกาศรายละเอียด"}</h2>
              {entry?.body && <p>{entry.body}</p>}
              {person && (
                <div className={styles.byline}>
                  <strong>{person.title}</strong>
                  {person.position && <span>{person.position}</span>}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
