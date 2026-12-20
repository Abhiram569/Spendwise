"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/calculations/finance";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/types/domain";

interface IncomeExpenseChartProps {
  data: TrendPoint[];
  currency: CurrencyCode;
  height?: number;
}

export function IncomeExpenseChart({
  data,
  currency,
  height = 290,
}: IncomeExpenseChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="swIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#27C98B" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#27C98B" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="swExpenses" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F16C78" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#F16C78" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="swSavings" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8B7CFF" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#8B7CFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border-subtle)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-subtle)",
              borderRadius: "12px",
              fontSize: "12px",
              color: "var(--text-primary)",
            }}
            formatter={(value, name) => [
              formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
              String(name ?? ""),
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            iconType="circle"
          />
          <Area
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="#27C98B"
            strokeWidth={2}
            fill="url(#swIncome)"
          />
          <Area
            type="monotone"
            dataKey="expenses"
            name="Expenses"
            stroke="#F16C78"
            strokeWidth={2}
            fill="url(#swExpenses)"
          />
          <Area
            type="monotone"
            dataKey="savings"
            name="Net Savings"
            stroke="#8B7CFF"
            strokeWidth={2}
            fill="url(#swSavings)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
