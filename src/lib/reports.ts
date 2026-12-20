import {
  calculateBudgetUtilizations,
  filterTransactionsByRange,
  getCategoryBreakdown,
} from "@/lib/calculations/finance";
import { formatCurrency, formatDisplayDate } from "@/lib/format";
import type {
  Budget,
  CurrencyCode,
  DateFormatOption,
  Transaction,
} from "@/types/domain";

export type ReportType =
  | "monthly_expense"
  | "monthly_income"
  | "category_breakdown"
  | "yearly_summary"
  | "budget_performance";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  dateFormat: DateFormatOption = "DD MMM YYYY",
): string {
  const headers = [
    "Date",
    "Description",
    "Type",
    "Category",
    "Payment Method",
    "Amount",
    "Notes",
  ];
  const rows = transactions.map((tx) =>
    [
      formatDisplayDate(tx.transaction_date, dateFormat),
      tx.description,
      tx.type,
      tx.category,
      tx.payment_method,
      tx.amount.toFixed(2),
      tx.notes ?? "",
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\r\n");
}

export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function generateReportPdf(params: {
  reportType: ReportType;
  title: string;
  periodLabel: string;
  startDate: Date;
  endDate: Date;
  transactions: Transaction[];
  budgets: Budget[];
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  userName: string;
}): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const filteredTxs = filterTransactionsByRange(params.transactions, {
    start: params.startDate,
    end: params.endDate,
  }).sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  const totalIncome = filteredTxs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filteredTxs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const netSavings = totalIncome - totalExpenses;

  // Brand Header
  doc.setFillColor(11, 13, 18);
  doc.rect(0, 0, pageWidth, 88, "F");

  doc.setTextColor(139, 124, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("SpendWise", 40, 42);

  doc.setTextColor(245, 246, 250);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(params.title, 40, 62);

  doc.setTextColor(154, 163, 178);
  doc.setFontSize(9);
  doc.text(`Account: ${params.userName}`, pageWidth - 40, 38, { align: "right" });
  doc.text(`Period: ${params.periodLabel}`, pageWidth - 40, 52, { align: "right" });
  doc.text(
    `Generated: ${formatDisplayDate(new Date().toISOString().slice(0, 10), params.dateFormat)}`,
    pageWidth - 40,
    66,
    { align: "right" },
  );

  // Summary strip
  const boxY = 112;
  const boxW = (pageWidth - 80 - 24) / 3;
  const cards = [
    { label: "Total Income", value: formatCurrency(totalIncome, params.currency), color: [39, 201, 139] as const },
    { label: "Total Expenses", value: formatCurrency(totalExpenses, params.currency), color: [241, 108, 120] as const },
    { label: "Net Savings", value: formatCurrency(netSavings, params.currency), color: [139, 124, 255] as const },
  ];

  cards.forEach((card, i) => {
    const x = 40 + i * (boxW + 12);
    doc.setFillColor(244, 245, 249);
    doc.roundedRect(x, boxY, boxW, 56, 6, 6, "F");
    doc.setTextColor(100, 110, 128);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(card.label, x + 14, boxY + 20);
    doc.setTextColor(card.color[0], card.color[1], card.color[2]);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(card.value, x + 14, boxY + 41);
  });

  let nextY = 192;

  if (params.reportType === "budget_performance") {
    const utilizations = calculateBudgetUtilizations(params.budgets, params.transactions);
    doc.setTextColor(17, 20, 28);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Budget Performance", 40, nextY);

    autoTable(doc, {
      startY: nextY + 10,
      head: [["Budget", "Category", "Allocated", "Spent", "Remaining", "Used"]],
      body: utilizations.map((u) => [
        u.budget.name,
        u.budget.category,
        formatCurrency(u.budget.amount, params.currency),
        formatCurrency(u.spent, params.currency),
        formatCurrency(u.remaining, params.currency),
        `${u.percentage}%`,
      ]),
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [23, 27, 37], textColor: [245, 246, 250] },
      margin: { left: 40, right: 40 },
    });
    nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 80;
    nextY += 24;
  } else {
    const breakdownType = params.reportType === "monthly_income" ? "income" : "expense";
    const cats = getCategoryBreakdown(filteredTxs, breakdownType);
    if (cats.length > 0) {
      doc.setTextColor(17, 20, 28);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(
        breakdownType === "income" ? "Income by Category" : "Spending by Category",
        40,
        nextY,
      );

      autoTable(doc, {
        startY: nextY + 10,
        head: [["Category", "Transactions", "Amount", "Share"]],
        body: cats.map((c) => [
          c.category,
          String(c.count),
          formatCurrency(c.amount, params.currency),
          `${c.percentage}%`,
        ]),
        styles: { fontSize: 9, cellPadding: 6 },
        headStyles: { fillColor: [23, 27, 37], textColor: [245, 246, 250] },
        margin: { left: 40, right: 40 },
      });
      nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 80;
      nextY += 24;
    }
  }

  // Transaction table
  const reportTxs =
    params.reportType === "monthly_expense"
      ? filteredTxs.filter((t) => t.type === "expense")
      : params.reportType === "monthly_income"
        ? filteredTxs.filter((t) => t.type === "income")
        : filteredTxs;

  if (nextY > 680) {
    doc.addPage();
    nextY = 48;
  }

  doc.setTextColor(17, 20, 28);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`Transactions (${reportTxs.length})`, 40, nextY);

  autoTable(doc, {
    startY: nextY + 10,
    head: [["Date", "Description", "Category", "Method", "Type", "Amount"]],
    body:
      reportTxs.length > 0
        ? reportTxs.map((tx) => [
            formatDisplayDate(tx.transaction_date, params.dateFormat),
            tx.description,
            tx.category,
            tx.payment_method,
            tx.type === "income" ? "Income" : "Expense",
            formatCurrency(tx.amount, params.currency, { showSign: tx.type === "income" }),
          ])
        : [["—", "No transactions in this period", "—", "—", "—", "—"]],
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [108, 99, 255], textColor: [255, 255, 255] },
    margin: { left: 40, right: 40 },
  });

  const slug = params.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`spendwise-${slug}.pdf`);
}
