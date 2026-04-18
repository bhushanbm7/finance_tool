import { clamp } from "./ui.js";

export function sipProjection({ monthlyInvestment, annualRatePct, years }) {
  const p = Math.max(0, Number(monthlyInvestment) || 0);
  const annual = clamp(Number(annualRatePct) || 0, 0, 100);
  const n = Math.max(0, Math.round((Number(years) || 0) * 12));
  const r = annual / 100 / 12;

  const points = [];
  let value = 0;

  for (let m = 1; m <= n; m++) {
    // Deposit at start of month; compound monthly for chart smoothness.
    value = (value + p) * (1 + r);
    points.push({ month: m, invested: p * m, value });
  }

  const invested = p * n;
  const finalValue = value;
  const returns = finalValue - invested;
  return { invested, finalValue, returns, points };
}

export function emiSchedule({ principal, annualRatePct, years }) {
  const P = Math.max(0, Number(principal) || 0);
  const annual = clamp(Number(annualRatePct) || 0, 0, 100);
  const n = Math.max(0, Math.round((Number(years) || 0) * 12));
  const r = annual / 100 / 12;

  if (P === 0 || n === 0) {
    return { emi: 0, totalPayment: 0, totalInterest: 0, rows: [] };
  }

  const pow = Math.pow(1 + r, n);
  const emi = r === 0 ? P / n : (P * r * pow) / (pow - 1);

  const rows = [];
  let balance = P;
  let totalInterest = 0;

  for (let m = 1; m <= n; m++) {
    const interest = r === 0 ? 0 : balance * r;
    const principalPaid = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;
    rows.push({
      month: m,
      emi,
      principal: principalPaid,
      interest,
      balance,
    });
    if (balance <= 0) break;
  }

  const totalPayment = rows.reduce((s, row) => s + row.emi, 0);
  return { emi, totalPayment, totalInterest, rows };
}

export function savingsProjection({ monthlyContribution, annualRatePct, years }) {
  // Same engine as SIP; different naming for comparison UX.
  return sipProjection({ monthlyInvestment: monthlyContribution, annualRatePct, years });
}

