import { describe, expect, it } from "vitest";
import { assessReceipt } from "@/lib/receipt";

const good = {
  is_payment_receipt: true,
  status: "Transaction Successful",
  paid_to: "PROMADA KU PATI SANKULA SIR",
  banking_name: "Pramod Kumar Pati",
  mobile: "+91 ••••2158",
  transaction_id: "T2609291712113886938576",
  utr: "565650307849",
  amount: "1,200",
};

describe("PhonePe receipt verification", () => {
  it("verifies a receipt paid to Pramod Kumar Pati with matching amount", () => {
    const r = assessReceipt(good, 1200, { txn: [], utr: [] });
    expect(r.verdict).toBe("verified");
  });

  it("flags a different payee", () => {
    const r = assessReceipt({ ...good, paid_to: "RAMESH STORE", banking_name: "Ramesh" }, 1200, { txn: [], utr: [] });
    expect(r.verdict).toBe("mismatch");
  });

  it("flags an amount that differs from what the parent entered", () => {
    expect(assessReceipt(good, 1500, { txn: [], utr: [] }).verdict).toBe("mismatch");
  });

  it("flags a reused UTR", () => {
    expect(assessReceipt(good, 1200, { txn: [], utr: ["565650307849"] }).verdict).toBe("mismatch");
  });
});
