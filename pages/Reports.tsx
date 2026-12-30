import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
export default function ReportsPage({
  select,
  act,
  dates,
  report,
  choose,
  reports,
  print,
  head,
  rows,
  first,
  last,
}: PageContext) {
  return (
    <section className="paper">
      <div className="bar controls">
        <select value={report} onChange={(e) => choose(e.target.value)}>
          {Object.keys(reports).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {dates}
        {print}
        <button
          onClick={() =>
            act("xlsx", {
              rows: [[report, first, last], head.split("|"), ...rows],
            })
          }
        >
          Excel
        </button>
      </div>
      <h3>
        {report} · {first} — {last}
      </h3>
      <Table head={head} rows={rows} />
    </section>
  );
}
