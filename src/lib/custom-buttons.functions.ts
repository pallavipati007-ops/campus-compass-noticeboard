import { createServerFn } from "@tanstack/react-start";
import {
  customApplicationInputSchema,
  customButtonFieldsSchema,
  validateCustomApplication,
} from "./custom-button-rules";

export const getCustomButtons = createServerFn({ method: "GET" }).handler(async () => {
  const { listActiveCustomButtons } = await import("./custom-buttons.server");
  return listActiveCustomButtons();
});

export const submitCustomApplication = createServerFn({ method: "POST" })
  .inputValidator((data) => customApplicationInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    const { db, getSession, todayKolkata } = await import("./core.server");
    setResponseHeader("Cache-Control", "private, no-store");

    const { data: raw, error } = await db()
      .from("custom_buttons")
      .select(
        "id,title,title_or,title_en,audience,fields,eligible_classes,is_active,last_date,action_type,fee_amount,is_exam,roll_prefix,next_roll",
      )
      .eq("id", data.buttonId)
      .maybeSingle();

    if (error || !raw) throw new Error("Application form not found.");

    const button = raw as {
      id: string;
      title: string;
      title_or: string;
      title_en: string;
      audience: string;
      fields: unknown;
      eligible_classes: string[] | null;
      is_active: boolean;
      last_date: string | null;
      action_type: string;
      fee_amount: number | null;
      is_exam: boolean | null;
      roll_prefix: string | null;
      next_roll: number | null;
    };

    if (!button.is_active || (button.last_date && button.last_date < todayKolkata())) {
      throw new Error("Applications are closed.");
    }
    if (button.action_type !== "form") {
      throw new Error("This button does not accept applications.");
    }
    if (!["school", "external", "both"].includes(button.audience)) {
      throw new Error("This application is not configured correctly.");
    }

    const parsedFields = customButtonFieldsSchema.safeParse(button.fields);
    if (!parsedFields.success) throw new Error("This application form is not ready yet.");

    const values = validateCustomApplication(
      parsedFields.data,
      data.values,
      button.eligible_classes ?? [],
      button.audience,
    );

    const session = data.token ? await getSession(data.token) : null;
    if (data.token && !session) throw new Error("Your login has expired. Please sign in again.");
    if (button.audience === "school" && session?.role !== "student") {
      throw new Error("Sign in as a student to apply for this school-only form.");
    }
    if (button.audience === "external" && session?.role === "student") {
      throw new Error("This form is for outside applicants.");
    }

    let student: { id: string; name: string; phone: string; class_name: string } | null = null;
    if (session?.role === "student") {
      const { data: row } = await db()
        .from("students")
        .select("id,name,phone,class_name")
        .eq("id", session.subject_id)
        .maybeSingle();
      if (!row) throw new Error("Student profile not found.");
      student = row as { id: string; name: string; phone: string; class_name: string };
      values["applicant_name"] = student.name;
      values["phone"] = student.phone.replace(/\D/g, "").slice(-10);
      if (parsedFields.data.some((field) => field.key === "class_name")) {
        values["class_name"] = student.class_name;
      }
      if (
        button.audience !== "external" &&
        button.eligible_classes?.length &&
        !button.eligible_classes.includes(student.class_name)
      ) {
        throw new Error("Your class is not eligible for this application.");
      }
    }

    const feeAmount = Number(button.fee_amount ?? 0);
    const answers: Record<string, string> = { ...values };
    let paymentStatus = feeAmount > 0 ? "pending" : "free";

    if (feeAmount > 0) {
      const mode = data.payment?.mode ?? "offline";
      const utr = (data.payment?.utr ?? "").trim();
      if (mode === "phonepe" && !utr) {
        throw new Error("Enter the UTR / Transaction number for PhonePe/UPI payment.");
      }
      answers["_payment_mode"] = mode;
      answers["_utr"] = utr;
      if (data.payment?.note) answers["_payment_note"] = data.payment.note;
      paymentStatus = "pending";
    }

    const seq = Number(button.next_roll ?? 1);
    const prefix = (button.roll_prefix || "SSVM").trim().toUpperCase();
    const rollNumber = `${prefix}-${String(seq).padStart(4, "0")}`;
    await db().from("custom_buttons").update({ next_roll: seq + 1 }).eq("id", button.id);

    const applicantName = values["applicant_name"] ?? "";
    const phone = values["phone"] ?? "";
    const className = student?.class_name ?? values["class_name"] ?? "";

    const { data: saved, error: saveError } = await db()
      .from("custom_applications")
      .insert({
        button_id: button.id,
        student_id: student?.id ?? null,
        applicant_name: applicantName.slice(0, 120),
        phone,
        class_name: className.slice(0, 80),
        answers,
        roll_number: rollNumber,
        status: feeAmount > 0 ? "pending" : "submitted",
        payment_status: paymentStatus,
      })
      .select("id,roll_number")
      .single();

    if (saveError || !saved) throw new Error("Could not save your application. Please try again.");

    return {
      id: saved.id as string,
      rollNumber: saved.roll_number as string,
      title: button.title_or || button.title_en || button.title,
      isExam: Boolean(button.is_exam),
    };
  });
