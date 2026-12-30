import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
export default function ExpensesPage({
  stats,
  cash,
  revenue,
  head,
  rows,
  expenses,
  month,
  spent,
}: PageContext) {
  return (
    <>
      {stats([
        ["Month", month],
        ["Collected", cash(revenue(month))],
        ["Expenses", cash(spent)],
        ["Net income", cash(revenue(month) - spent)],
      ])}
      <section>
        <Table
          head="Date|Category|Details|Cost"
          rows={expenses.map((e: Row) => [
            e.date,
            e.category,
            e.detail,
            cash(e.amount),
          ])}
        />
      </section>
    </>
  );
}
