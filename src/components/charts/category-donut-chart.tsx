"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryBreakdownItem } from "@/lib/calculations/finance";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/types/domain";

interface CategoryDonutChartProps {
  data: CategoryBreakdownItem[];
  currency: CurrencyCode;
}

export function CategoryDonutChart({ data, currency }: CategoryDonutChartProps) {
  const total = data.reduce((s, d) => s + d.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.category} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-subtle)",
                borderRadius: "12px",
                fontSize: "12px",
                color: "var(--text-primary)",
              }}
              formatter={(value) => [
                formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
                "Spent",
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-[var(--text-secondary)]">Total</span>
          <span className="text-base font-semibold tabular-nums">
            {formatCurrency(total, currency, { compact: total >= 1000000 })}
          </span>
        </div>
      </div>

      <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-1">
        {data.map((item) => (
          <div
            key={item.category}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-[var(--text-primary)]">
                {item.category}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 tabular-nums">
              <span className="font-medium">
                {formatCurrency(item.amount, currency)}
              </span>
              <span className="w-10 text-right text-[var(--text-secondary)]">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
