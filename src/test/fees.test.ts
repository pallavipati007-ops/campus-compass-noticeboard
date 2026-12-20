import { describe, expect, it } from "vitest";
import { computeDues, monthlyFee, resolveFeeStructure, upiLink } from "@/lib/fees";

const fees = { school_fee: 500, vehicle_fee: 300, tuition_fee: 200 };
const rules = { session_start: "2026-04-01", due_day: 10, late_fee_per_month: 50 };

describe("fee rules", () => {
  it("monthly fee adds vehicle and tuition only when the student uses them", () => {
    expect(monthlyFee(fees, { uses_vehicle: false, takes_tuition: false })).toBe(500);
    expect(monthlyFee(fees, { uses_vehicle: true, takes_tuition: true })).toBe(1000);
  });

  it("uses each student's fee override and adds their fixed monthly increment to every monthly bill", () => {
    const studentFees = resolveFeeStructure(fees, { school_fee: 700, vehicle_fee: null, tuition_fee: 150 });
    expect(studentFees).toEqual({ school_fee: 700, vehicle_fee: 300, tuition_fee: 150 });
    const dues = computeDues(studentFees, rules, { uses_vehicle: false, takes_tuition: false }, 0, new Date(2026, 3, 15), 40);
    expect(dues.monthly).toBe(740);
    expect(dues.base).toBe(740);
  });

  it("charges every month from session start and a late fee per unpaid overdue month", () => {
    // June 15: April, May, June are due (3 months), all past the 10th -> 3 overdue
    const d = computeDues(fees, rules, { uses_vehicle: false, takes_tuition: false }, 500, new Date(2026, 5, 15));
    expect(d.base).toBe(1500);
    expect(d.unpaidOverdue).toBe(2);
    expect(d.lateFee).toBe(100);
    expect(d.balance).toBe(1100);
  });

  it("does not add late fee for the current month before the due day", () => {
    const d = computeDues(fees, rules, { uses_vehicle: false, takes_tuition: false }, 1000, new Date(2026, 5, 5));
    expect(d.lateFee).toBe(0);
    expect(d.balance).toBe(500);
  });

  it("builds the PhonePe UPI link for Pramod Kumar Pati", () => {
    expect(upiLink("9658122158@paytm", "Pramod Kumar Pati")).toBe(
      "upi://pay?pa=9658122158@paytm&pn=Pramod%20Kumar%20Pati",
    );
  });
  it('pre-fills the school receiver, amount and month in the UPI app', () => {
    const link = new URL(upiLink('9658122158@paytm', 'Pramod Kumar Pati', 1200, 'December 2026'));
    expect(link.searchParams.get('pa')).toBe('9658122158@paytm');
    expect(link.searchParams.get('am')).toBe('1200.00');
    expect(link.searchParams.get('tn')).toBe('December 2026');
  });
});
