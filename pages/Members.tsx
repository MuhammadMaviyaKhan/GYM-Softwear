import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
export default function MembersPage({
  members,
  match,
  finder,
  status,
  filter,
  select,
  memberButton,
  rd,
  plans,
  term,
  badge,
  head,
  rows,
}: PageContext) {
  return (
    <section>
      <div className="bar">
        {finder}
        <select value={filter} onChange={(e) => select(e.target.value)}>
          {["All", "Active", "Expired", "Frozen", "Suspended", "Upcoming"].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      </div>
      <Table
        head="Member|ID|Phone|Plan|Expires|Status"
        rows={members
          .filter(
            (m: Row) => match(m) && (filter === "All" || filter === status(m)),
          )
          .map((m: Row) => [
            memberButton(m),
            rd(m.id),
            m.phone,
            plans.find((p: Row) => p.id === term(m).planId)?.name,
            term(m).expiry,
            badge(status(m)),
          ])}
      />
    </section>
  );
}
