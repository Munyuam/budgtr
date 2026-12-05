import { Transaction } from "@/data/types";

export interface StatementSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  transactionCount: number;
  reportPeriod: string;
  generatedAt: Date;
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatCurrency = (amount: number) =>
  `MWK ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return escapeHtml(value);

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const buildRow = (transaction: Transaction) => {
  const isIncome = transaction.type === "income";
  const description =
    transaction.label && transaction.label !== "Transaction"
      ? escapeHtml(transaction.label)
      : "&mdash;";
  const category = escapeHtml(transaction.category || "Uncategorized");
  const amount = escapeHtml(formatCurrency(transaction.amount));
  const date = formatDate(transaction.transaction_date);
  const time = formatTime(transaction.transaction_date);

  return `
    <tr>
      <td class="date-cell">
        <span class="date">${date}</span>
        ${time ? `<span class="time">${time}</span>` : ""}
      </td>
      <td class="description-cell">${description}</td>
      <td class="category-cell">${category}</td>
      <td class="type-cell">${isIncome ? "Income" : "Expense"}</td>
      <td class="amount-cell">${isIncome ? "" : "&minus;"}${amount}</td>
    </tr>
  `;
};

export function buildTransactionStatementHtml(
  transactions: Transaction[],
  summary: StatementSummary,
): string {
  const rows = transactions.map(buildRow).join("");

  const generatedAt = summary.generatedAt.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Transaction Statement</title>
    <style>
      @page {
        size: A4;
        margin: 20mm 18mm 18mm;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #1a1a1a;
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 15px;
        line-height: 1.5;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 24px;
        padding-bottom: 10px;
        border-bottom: 1px solid #1a1a1a;
      }

      .document-title {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.3px;
        text-transform: uppercase;
      }

      .document-subtitle {
        margin: 2px 0 0;
        font-size: 12px;
        color: #444444;
      }

      .header-meta {
        text-align: right;
        font-size: 12px;
        color: #444444;
      }

      .header-meta strong {
        color: #1a1a1a;
        font-weight: 600;
      }

      .section-title {
        margin: 18px 0 6px;
        padding-bottom: 4px;
        border-bottom: 1px solid #1a1a1a;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.4px;
        text-transform: uppercase;
      }

      .summary {
        width: 100%;
        border-collapse: collapse;
      }

      .summary th,
      .summary td {
        padding: 3px 0;
        font-size: 12px;
        text-align: left;
        vertical-align: top;
      }

      .summary th {
        width: 160px;
        font-weight: 400;
        color: #444444;
      }

      .summary td {
        font-weight: 600;
        text-align: right;
        white-space: nowrap;
      }

      .summary .total th,
      .summary .total td {
        padding-top: 6px;
        border-top: 1px solid #1a1a1a;
        font-weight: 700;
      }

      table.transactions {
        width: 100%;
        border-collapse: collapse;
      }

      table.transactions th {
        background: #f2f2f2;
        border-top: 1px solid #1a1a1a;
        border-bottom: 1px solid #1a1a1a;
        padding: 6px 8px;
        font-size: 12px;
        font-weight: 700;
        text-align: left;
        text-transform: uppercase;
        letter-spacing: 0.2px;
      }

      table.transactions td {
        padding: 6px 8px;
        border-bottom: 1px solid #d9d9d9;
        font-size: 12px;
        vertical-align: top;
      }

      table.transactions th:first-child,
      table.transactions td:first-child {
        padding-left: 0;
      }

      table.transactions th:last-child,
      table.transactions td:last-child {
        padding-right: 0;
        text-align: right;
      }

      thead {
        display: table-header-group;
      }

      tr {
        page-break-inside: avoid;
      }

      .date-cell {
        width: 92px;
        white-space: nowrap;
      }

      .date {
        display: block;
        font-weight: 600;
      }

      .time {
        display: block;
        margin-top: 1px;
        color: #666666;
        font-size: 11px;
      }

      .description-cell {
        word-break: break-word;
      }

      .category-cell {
        width: 120px;
        word-break: break-word;
      }

      .type-cell {
        width: 72px;
      }

      .amount-cell {
        width: 118px;
        white-space: nowrap;
        font-weight: 600;
      }

      .empty-state {
        margin-top: 8px;
        padding: 20px;
        border: 1px solid #d9d9d9;
        text-align: center;
        color: #444444;
      }

      .footer {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        margin-top: 20px;
        padding-top: 8px;
        border-top: 1px solid #d9d9d9;
        color: #666666;
        font-size: 11px;
      }
    </style>
  </head>
  <body>
    <header class="header">
      <div>
        <h1 class="document-title">Transaction Statement</h1>
        <p class="document-subtitle">
          Account transaction record for the period stated below.
        </p>
      </div>
      <div class="header-meta">
        <div>Reporting period: <strong>${escapeHtml(
          summary.reportPeriod,
        )}</strong></div>
        <div>Generated: <strong>${escapeHtml(generatedAt)}</strong></div>
      </div>
    </header>

    <h2 class="section-title">Summary</h2>
    <table class="summary">
      <tr>
        <th>Total income</th>
        <td>${escapeHtml(formatCurrency(summary.totalIncome))}</td>
      </tr>
      <tr>
        <th>Total expenses</th>
        <td>${escapeHtml(formatCurrency(summary.totalExpenses))}</td>
      </tr>
      <tr class="total">
        <th>Net balance</th>
        <td>${escapeHtml(formatCurrency(summary.netBalance))}</td>
      </tr>
      <tr>
        <th>Number of transactions</th>
        <td>${summary.transactionCount}</td>
      </tr>
    </table>

    <h2 class="section-title">Transactions</h2>
    ${
      transactions.length > 0
        ? `<table class="transactions">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description / Notes</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>`
        : `<div class="empty-state">No transactions were recorded for this reporting period.</div>`
    }

    <footer class="footer">
      <span>End of statement</span>
    </footer>
  </body>
</html>`;
}
