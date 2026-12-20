// PhonePe receipt verification rules (pure, testable).

export type ReceiptFields = {
  is_payment_receipt?: boolean;
  status?: string;
  paid_to?: string;
  banking_name?: string;
  mobile?: string;
  transaction_id?: string;
  utr?: string;
  debited_account?: string;
  amount?: number | string;
  date_time?: string;
};

export const EXPECTED_PAYEE = {
  paidToContains: ["PROMADA", "PRAMOD", "PRAMODA"],
  bankingName: "pramod kumar pati",
  mobileLast4: "2158",
};

export function assessReceipt(
  f: ReceiptFields,
  enteredAmount: number,
  alreadyUsed: { txn: string[]; utr: string[] },
) {
  const notes: string[] = [];
  let ok = true;
  const fail = (n: string) => {
    ok = false;
    notes.push("✗ " + n);
  };
  const pass = (n: string) => notes.push("✓ " + n);

  if (f.is_payment_receipt === false) fail("Image is not a payment receipt");
  const status = (f.status ?? "").toLowerCase();
  if (status && !/(success|completed|paid)/.test(status)) fail(`Payment status is "${f.status}"`);

  const paidTo = (f.paid_to ?? "").toUpperCase();
  const bank = (f.banking_name ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  if (EXPECTED_PAYEE.paidToContains.some((p) => paidTo.includes(p)) || bank.includes(EXPECTED_PAYEE.bankingName))
    pass("Paid to Pramod Kumar Pati");
  else fail(`Paid to "${f.paid_to ?? "unknown"}" does not match the school account`);

  const mobile = (f.mobile ?? "").replace(/\D/g, "");
  if (mobile && mobile.endsWith(EXPECTED_PAYEE.mobileLast4)) pass("Mobile ends with 2158");
  else if (mobile) fail("Mobile number does not end with 2158");

  const txn = (f.transaction_id ?? "").trim();
  if (/^T\d{12,}$/i.test(txn)) pass("Transaction ID format valid");
  else fail("Transaction ID missing or invalid");
  if (txn && alreadyUsed.txn.includes(txn)) fail("Transaction ID already used in another payment");

  const utr = (f.utr ?? "").replace(/\s/g, "");
  if (/^\d{10,14}$/.test(utr)) pass("UTR number valid");
  else fail("UTR number missing or invalid");
  if (utr && alreadyUsed.utr.includes(utr)) fail("UTR already used in another payment");

  const amt = Number(String(f.amount ?? "").replace(/[^\d.]/g, ""));
  if (amt > 0 && Math.abs(amt - enteredAmount) < 0.01) pass(`Amount ₹${amt} matches`);
  else fail(`Amount on receipt (₹${amt || "?"}) does not match ₹${enteredAmount}`);

  return { verdict: ok ? ("verified" as const) : ("mismatch" as const), notes, amount: amt || null, txn, utr };
}
