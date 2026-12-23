import { z } from "zod";
import { SCHOOL_CLASSES } from "./portal-rules";

export const CUSTOM_BUTTON_FIELD_TYPES = [
  "text",
  "tel",
  "email",
  "number",
  "date",
  "textarea",
  "select",
  "class",
] as const;

export const customButtonFieldSchema = z
  .object({
    key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
    label: z.string().trim().min(1).max(80),
    type: z.enum(CUSTOM_BUTTON_FIELD_TYPES),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === "select" && !field.options?.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least one choice" });
    }
  });

export const customButtonFieldsSchema = z
  .array(customButtonFieldSchema)
  .min(2)
  .max(30)
  .superRefine((fields, ctx) => {
    const keys = new Set<string>();
    fields.forEach((field, index) => {
      if (keys.has(field.key)) {
        ctx.addIssue({ code: "custom", path: [index, "key"], message: "Field keys must be unique" });
      }
      keys.add(field.key);
    });

    const nameIndex = fields.findIndex((f) => f.key === "applicant_name" || f.key === "name");
    if (nameIndex < 0 || !fields[nameIndex]?.required) {
      ctx.addIssue({ code: "custom", path: [nameIndex < 0 ? 0 : nameIndex, "required"], message: "Student name is required" });
    }

    const phoneIndex = fields.findIndex((f) => f.key === "phone");
    if (phoneIndex < 0 || !fields[phoneIndex]?.required) {
      ctx.addIssue({ code: "custom", path: [phoneIndex < 0 ? 0 : phoneIndex, "required"], message: "Phone number is required" });
    }
  });

export const customApplicationPaymentSchema = z.object({
  mode: z.enum(["phonepe", "offline"]),
  utr: z.string().trim().max(60).optional(),
  note: z.string().trim().max(240).optional(),
});

export const customApplicationInputSchema = z.object({
  buttonId: z.string().uuid(),
  token: z.string().min(20).optional(),
  values: z
    .record(z.string().max(40), z.string().max(2000))
    .refine((values) => Object.keys(values).length <= 30, "Too many form fields"),
  payment: customApplicationPaymentSchema.optional(),
});

export type CustomButtonField = z.infer<typeof customButtonFieldSchema>;
export type CustomApplicationInput = z.infer<typeof customApplicationInputSchema>;

export function validateCustomApplication(
  fields: CustomButtonField[],
  values: Record<string, string>,
  eligibleClasses: string[],
  audience: string = "both",
) {
  const configured = new Map(fields.map((field) => [field.key, field]));
  const clean: Record<string, string> = {};

  for (const [key, value] of Object.entries(values)) {
    const field = configured.get(key);
    if (!field) continue;
    const text = value.trim();
    if (field.required && !text) throw new Error(`${field.label} is required.`);
    if (text.length > 2000) throw new Error(`${field.label} is too long.`);
    if (field.type === "email" && text && !z.string().email().safeParse(text).success) {
      throw new Error(`Enter a valid ${field.label.toLocaleLowerCase()}.`);
    }
    if (field.type === "select" && text && !field.options?.includes(text)) {
      throw new Error(`Choose a valid ${field.label.toLocaleLowerCase()}.`);
    }
    if (field.type === "class" && text && !SCHOOL_CLASSES.includes(text as (typeof SCHOOL_CLASSES)[number])) {
      throw new Error("Choose a valid school class.");
    }
    clean[key] = text;
  }

  for (const field of fields) {
    if (field.required && !clean[field.key]?.trim()) {
      throw new Error(`${field.label} is required.`);
    }
  }

  const applicantName = (clean["applicant_name"] ?? clean["name"] ?? "").trim();
  if (!applicantName) throw new Error("Student name is required.");
  clean["applicant_name"] = applicantName;

  const phone = (clean["phone"] ?? "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) throw new Error("Enter a 10-digit mobile number.");
  clean["phone"] = phone;

  const className = clean["class_name"] ?? "";
  if (audience !== "external" && className && eligibleClasses.length && !eligibleClasses.includes(className)) {
    throw new Error("This class is not eligible for this application.");
  }

  return clean;
}
