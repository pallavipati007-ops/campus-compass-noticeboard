import { z } from "zod";
import { SCHOOL_CLASSES } from "./portal-rules";

export const CUSTOM_BUTTON_FIELD_TYPES = ["text", "tel", "email", "number", "date", "textarea", "select", "class"] as const;

export const customButtonFieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
  label: z.string().trim().min(1).max(80),
  type: z.enum(CUSTOM_BUTTON_FIELD_TYPES),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
}).superRefine((field, ctx) => {
  if (field.type === "select" && !field.options?.length) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least one choice" });
  }
});

export const customButtonFieldsSchema = z.array(customButtonFieldSchema).min(2).max(30).superRefine((fields, ctx) => {
  const keys = new Set<string>();
  fields.forEach((field, index) => {
    if (keys.has(field.key)) ctx.addIssue({ code: "custom", path: [index, "key"], message: "Field keys must be unique" });
    keys.add(field.key);
  });
  for (const key of ["name", "phone"]) {
    const index = fields.findIndex((field) => field.key === key);
    if (index < 0 || !fields[index]?.required) {
      ctx.addIssue({ code: "custom", path: [index < 0 ? 0 : index, "required"], message: `${key} is required` });
    }
  }
});

export const customApplicationInputSchema = z.object({
  buttonId: z.string().uuid(),
  token: z.string().min(20).optional(),
  values: z.record(z.string().max(40), z.string().max(2000)).refine((values) => Object.keys(values).length <= 30, "Too many form fields"),
});

export type CustomButtonField = z.infer<typeof customButtonFieldSchema>;
export type CustomApplicationInput = z.infer<typeof customApplicationInputSchema>;

export function validateCustomApplication(
  fields: CustomButtonField[],
  values: Record<string, string>,
  eligibleClasses: string[],
) {
  const configured = new Map(fields.map((field) => [field.key, field]));
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    const field = configured.get(key);
    if (!field) throw new Error("This form has changed. Please reload and try again.");
    const text = value.trim();
    if (field.required && !text) throw new Error(`${field.label} is required.`);
    if (text.length > 2000) throw new Error(`${field.label} is too long.`);
    if (field.type === "email" && text && !z.string().email().safeParse(text).success) throw new Error(`Enter a valid ${field.label.toLocaleLowerCase()}.`);
    if (field.type === "select" && text && !field.options?.includes(text)) throw new Error(`Choose a valid ${field.label.toLocaleLowerCase()}.`);
    if (field.type === "class" && text && !SCHOOL_CLASSES.includes(text as (typeof SCHOOL_CLASSES)[number])) throw new Error("Choose a valid school class.");
    clean[key] = text;
  }
  for (const field of fields) {
    if (field.required && !clean[field.key]?.trim()) throw new Error(`${field.label} is required.`);
  }
  const phone = (clean["phone"] ?? "").replace(/\D/g, "");
  if (phone.length !== 10) throw new Error("Enter a 10-digit mobile number.");
  clean["phone"] = phone;
  const className = clean["class_name"] ?? "";
  if (className && eligibleClasses.length && !eligibleClasses.includes(className)) throw new Error("This class is not eligible for this application.");
  return clean;
}