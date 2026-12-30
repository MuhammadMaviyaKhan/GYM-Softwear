import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
export default function OverviewPage({
  stats,
  members,
  visits,
  today,
  soon,
  cash,
  revenue,
  history,
  match,
  member,
  finder,
  status,
  expired,
  dues,
  balance,
  chart,
  filter,
  memberButton,
  head,
  rows,
  month,
}: PageContext) {
  return (
    <>
      {stats([
        ["Total members", members.length],
        [
          "Checked in today",
          visits.filter((v: Row) => v.entered.startsWith(today)).length,
        ],
        ["Expiring this week", soon.length],
        ["Collected today", cash(revenue(today))],
      ])}
      <section className="recent">
        <div className="bar">
          <h3>Recent visits</h3>
          {finder}
        </div>
        {history(
          visits.filter((v: Row) => match(member(v.memberId))).slice(0, 6),
          true,
        )}
      </section>
      {stats([
        [
          "Active memberships",
          members.filter((m: Row) => status(m) === "Active").length,
        ],
        ["Expired memberships", expired.length],
        ["Currently inside", visits.filter((v: Row) => !v.left).length],
        [
          "Pending dues",
          cash(dues.reduce((s: number, b: Row) => s + balance(b), 0)),
        ],
      ])}
      <section>
        <h3>Revenue · {cash(revenue(month))} this month</h3>
        <ResponsiveContainer width="100%" height={215}>
          <BarChart data={chart}>
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="PKR" fill="#60af84" radius={6} />
          </BarChart>
        </ResponsiveContainer>
      </section>
      <section>
        <h3>Upcoming expirations</h3>
        <Table
          head="Member|Expires|Phone"
          rows={soon.map((m: Row) => [
            memberButton(m),
            m.terms[0].expiry,
            m.phone,
          ])}
        />
      </section>
    </>
  );
}
