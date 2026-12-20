import { describe, expect, it } from "vitest";
import { readContent } from "@/lib/site-content";

describe("admin-editable site content", () => {
  it("shows the admin's saved text instead of the default", () => {
    expect(readContent({ school_name_en: "SSVM Sankhula" }, "school_name", "en")).toBe("SSVM Sankhula");
  });

  it("falls back to the default when the admin left a field empty", () => {
    expect(readContent({ school_name_en: "  " }, "school_name", "en")).toBe("Saraswati Shishu Vidya Mandir");
    expect(readContent({}, "upi_id", "or")).toBe("9658122158@paytm");
  });
});
