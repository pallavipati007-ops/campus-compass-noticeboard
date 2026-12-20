// Pure fee calculation shared by the student fee page and admin views.

export type FeeStructure = { school_fee: number; vehicle_fee: number; tuition_fee: number };
export type FeeRules = { session_start: string; due_day: number; late_fee_per_month: number };
export type StudentFeeFlags = { uses_vehicle: boolean; takes_tuition: boolean };
export type StudentFeeOverrides = { school_fee?: number | null; vehicle_fee?: number | null; tuition_fee?: number | null };

export function resolveFeeStructure(classFees: FeeStructure, individual: StudentFeeOverrides): FeeStructure {
  return {
    school_fee: Number(individual.school_fee ?? classFees.school_fee ?? 0),
    vehicle_fee: Number(individual.vehicle_fee ?? classFees.vehicle_fee ?? 0),
    tuition_fee: Number(individual.tuition_fee ?? classFees.tuition_fee ?? 0),
  };
}

export function monthlyFee(s: FeeStructure, flags: StudentFeeFlags) {
  return (
    Number(s.school_fee || 0) +
    (flags.uses_vehicle ? Number(s.vehicle_fee || 0) : 0) +
    (flags.takes_tuition ? Number(s.tuition_fee || 0) : 0)
  );
}

/** Number of fee months from session start up to and including the month of `today`. */
export function monthsElapsed(sessionStart: string, today: Date) {
  const start = new Date(sessionStart + "T00:00:00");
  const m = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth()) + 1;
  return Math.max(0, m);
}

/**
 * Dues rule:
 * - Every month from session start (inclusive) to the current month adds one monthly fee.
 * - A month counts as overdue once its due day has passed (current month only after due_day;
 *   all earlier months always). Each overdue month that is still unpaid adds the late fee.
 * - Approved payments are deducted, oldest months first.
 */
export function computeDues(
  s: FeeStructure,
  rules: FeeRules,
  flags: StudentFeeFlags,
  paidTotal: number,
  today: Date = new Date(),
  monthlyIncrement = 0,
) {
  const monthly = monthlyFee(s, flags) + Number(monthlyIncrement || 0);
  const months = monthsElapsed(rules.session_start, today);
  const base = monthly * months;
  const overdueMonths = Math.max(0, today.getDate() > rules.due_day ? months : months - 1);
  const paidMonths = monthly > 0 ? Math.floor(paidTotal / monthly) : months;
  const unpaidOverdue = Math.max(0, overdueMonths - paidMonths);
  const lateFee = unpaidOverdue * Number(rules.late_fee_per_month || 0);
  const balance = Math.max(0, base + lateFee - paidTotal);
  return { monthly, months, base, lateFee, unpaidOverdue, paidTotal, balance };
}

export function upiLink(upiId: string, name: string, amount?: number, note?: string) {
  let url = `upi://pay?pa=${encodeURIComponent(upiId).replace(/%40/g, '@')}&pn=${encodeURIComponent(name)}`;
  if (amount && amount > 0) url += `&am=${amount.toFixed(2)}&cu=INR`;
  if (note) url += `&tn=${encodeURIComponent(note)}`;
  return url;
}
