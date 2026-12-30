import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
export default function PlansPage({
  cash,
  plans,
  admin,
  open,
  head,
  rows,
}: PageContext) {
  return (
    <section>
      <h3>Membership packages</h3>
      <Table
        head="Plan|Duration|Price|Action"
        rows={plans.map((p: Row) => [
          p.name,
          p.months ? p.months + " mo" : p.days + " days",
          p.price ? cash(p.price) : "Set price",
          admin ? (
            <button onClick={() => open("Edit plan", p)}>Edit</button>
          ) : (
            "View only"
          ),
        ])}
      />
    </section>
  );
}
