"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import type {
  CategoryBreakdownItem,
  PaymentMethodBreakdownItem,
  TrendPoint,
} from "@/lib/calculations/finance";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/types/domain";

const tooltipStyle = {
  backgroundColor: "var(--bg-card)",
  borderColor: "var(--border-subtle)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "var(--text-primary)",
};

export function MonthlyBarComparisonChart({
  data,
  currency,
}: {
  data: TrendPoint[];
  currency: CurrencyCode;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis dataKey="label" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name) => [
              formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
              String(name ?? ""),
            ]}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} iconType="circle" />
          <Bar dataKey="income" name="Income" fill="#27C98B" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expenses" name="Expenses" fill="#F16C78" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SavingsTrendLineChart({
  data,
  currency,
}: {
  data: TrendPoint[];
  currency: CurrencyCode;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis dataKey="label" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [
              formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
              "Net Savings",
            ]}
          />
          <Line
            type="monotone"
            dataKey="savings"
            name="Net Savings"
            stroke="#8B7CFF"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#8B7CFF" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HorizontalCategoryBarChart({
  data,
  currency,
}: {
  data: CategoryBreakdownItem[];
  currency: CurrencyCode;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data.slice(0, 8)}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
          <XAxis
            type="number"
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
          />
          <YAxis
            type="category"
            dataKey="category"
            stroke="var(--text-secondary)"
            fontSize={11}
            width={92}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [
              formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
              "Amount",
            ]}
          />
          <Bar dataKey="amount" fill="#8B7CFF" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PaymentMethodBarChart({
  data,
  currency,
}: {
  data: PaymentMethodBreakdownItem[];
  currency: CurrencyCode;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis dataKey="method" stroke="var(--text-secondary)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [
              formatCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)), currency),
              "Spent",
            ]}
          />
          <Bar dataKey="amount" fill="#27C98B" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
