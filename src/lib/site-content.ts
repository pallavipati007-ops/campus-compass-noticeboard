// Registry of every admin-editable text and photo on the public site.
// Values live in the site_content table (key -> value); anything not saved falls back to these defaults.
// Bilingual fields are stored as `<key>_or` and `<key>_en`.

export type FieldKind = "text" | "textarea" | "image" | "url";
export type ContentField = {
  key: string;
  label: string;
  kind: FieldKind;
  bilingual?: boolean;
  def?: string | { or: string; en: string };
};
export type ContentGroup = { id: string; title: string; fields: ContentField[] };

export const CONTENT_GROUPS: ContentGroup[] = [
  {
    id: "brand",
    title: "Logo & school name",
    fields: [
      { key: "logo", label: "School logo", kind: "image" },
      { key: "school_name", label: "School name", kind: "text", bilingual: true, def: { or: "ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର", en: "Saraswati Shishu Vidya Mandir" } },
      { key: "school_place", label: "Place", kind: "text", bilingual: true, def: { or: "ସଂଖୁଳା, ଭଦ୍ରକ", en: "Sankhula, Bhadrak" } },
      { key: "motto", label: "Motto", kind: "text", bilingual: true, def: { or: "ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ", en: "Sā Vidyā Yā Vimuktaye" } },
      { key: "affiliation", label: "Affiliation line", kind: "text", bilingual: true, def: { or: "ଶିକ୍ଷା ବିକାଶ ସମିତି, ଓଡ଼ିଶା ଦ୍ୱାରା ପରିଚାଳିତ", en: "Run by Shiksha Vikash Samiti, Odisha" } },
    ],
  },
  {
    id: "hero",
    title: "Top banner",
    fields: [
      { key: "hero_image", label: "Banner photo", kind: "image" },
      { key: "hero_badge", label: "Small badge text", kind: "text", bilingual: true, def: { or: "ନାମଲେଖା ଚାଲିଛି ୨୦୨୬-୨୭", en: "Admissions open 2026-27" } },
      { key: "hero_title", label: "Big heading", kind: "text", bilingual: true, def: { or: "ସଂସ୍କାର, ଜ୍ଞାନ ଓ ଚରିତ୍ରର ମନ୍ଦିର", en: "A temple of values, knowledge and character" } },
      { key: "hero_subtitle", label: "Sub heading", kind: "textarea", bilingual: true, def: { or: "ଅରୁଣ ଠାରୁ ଦଶମ ଶ୍ରେଣୀ ପର୍ଯ୍ୟନ୍ତ ଭାରତୀୟ ସଂସ୍କୃତି ଭିତ୍ତିକ ଆଧୁନିକ ଶିକ୍ଷା।", en: "Modern education rooted in Indian culture, from Aruna to Class 10." } },
      { key: "student_btn", label: "Student login button", kind: "text", bilingual: true, def: { or: "ଛାତ୍ର/ଛାତ୍ରୀ ଲଗ୍‌ଇନ୍", en: "Student Login" } },
      { key: "teacher_btn", label: "Teacher login button", kind: "text", bilingual: true, def: { or: "ଆଚାର୍ଯ୍ୟ ଲଗ୍‌ଇନ୍", en: "Teacher Login" } },
    ],
  },
  {
    id: "overview",
    title: "An Overview",
    fields: [
      { key: "overview_title", label: "Heading", kind: "text", bilingual: true, def: { or: "ଅଣୁବିଶ୍ୱାସ — ସ୍କୁଲ୍ ପରିଚୟ", en: "An Overview" } },
      { key: "overview_body", label: "Text", kind: "textarea", bilingual: true, def: { or: "ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ସଂଖୁଳା ଏକ ଆଦର୍ଶ ଶିକ୍ଷାନୁଷ୍ଠାନ। ଏଠାରେ ପିଲାମାନଙ୍କୁ ପାଠ ସହିତ ସଂସ୍କାର, ଯୋଗ, ସଙ୍ଗୀତ, ସଂସ୍କୃତ ଓ ଖେଳକୁଦ ମାଧ୍ୟମରେ ସର୍ବାଙ୍ଗୀନ ବିକାଶ କରାଯାଏ।", en: "Saraswati Shishu Vidya Mandir, Sankhula is a model institution where children grow through academics together with values, yoga, music, Sanskrit and sports." } },
      { key: "overview_image", label: "Overview photo", kind: "image" },
      { key: "established", label: "Established year", kind: "text", def: "1995" },
    ],
  },
  {
    id: "principal",
    title: "Principal's message",
    fields: [
      { key: "principal_title", label: "Heading", kind: "text", bilingual: true, def: { or: "ପ୍ରଧାନାଚାର୍ଯ୍ୟଙ୍କ ବାର୍ତ୍ତା", en: "Principal's Message" } },
      { key: "principal_message", label: "Message", kind: "textarea", bilingual: true, def: { or: "ଆମର ଲକ୍ଷ୍ୟ ପ୍ରତ୍ୟେକ ଶିଶୁକୁ ଜ୍ଞାନୀ, ସଂସ୍କାରୀ ଓ ଦେଶଭକ୍ତ ନାଗରିକ ଭାବେ ଗଢ଼ିବା।", en: "Our goal is to shape every child into a knowledgeable, cultured and patriotic citizen." } },
      { key: "principal_name", label: "Name", kind: "text", bilingual: true, def: { or: "ପ୍ରଧାନାଚାର୍ଯ୍ୟ", en: "Principal" } },
      { key: "principal_photo", label: "Photo", kind: "image" },
    ],
  },
  {
    id: "secretary",
    title: "Secretary's message",
    fields: [
      { key: "secretary_title", label: "Heading", kind: "text", bilingual: true, def: { or: "ସମ୍ପାଦକଙ୍କ ବାର୍ତ୍ତା", en: "Secretary's Message" } },
      { key: "secretary_message", label: "Message", kind: "textarea", bilingual: true, def: { or: "ବିଦ୍ୟାଳୟ ପରିଚାଳନା ସମିତି ପ୍ରତ୍ୟେକ ଶିଶୁର ଉଜ୍ଜ୍ୱଳ ଭବିଷ୍ୟତ ପାଇଁ ସଦା ସମର୍ପିତ।", en: "The managing committee is always dedicated to the bright future of every child." } },
      { key: "secretary_name", label: "Name", kind: "text", bilingual: true, def: { or: "ସମ୍ପାଦକ", en: "Secretary" } },
      { key: "secretary_photo", label: "Photo", kind: "image" },
    ],
  },
  {
    id: "achievements",
    title: "Saphalata (achievements)",
    fields: [
      { key: "achievements_title", label: "Heading", kind: "text", bilingual: true, def: { or: "ଆମ ସଫଳତା", en: "Our Achievements" } },
      { key: "achievements_sub", label: "Sub heading", kind: "text", bilingual: true, def: { or: "ଗର୍ବିତ ଛାତ୍ରଛାତ୍ରୀ — ବୋର୍ଡ, ବୃତ୍ତି ଓ ପୁରସ୍କାର", en: "Proud students — board, scholarships and awards" } },
      ...[1, 2, 3, 4, 5, 6].flatMap((n): ContentField[] => [
        { key: `ach${n}_photo`, label: `Achiever ${n} photo`, kind: "image" },
        { key: `ach${n}_name`, label: `Achiever ${n} name`, kind: "text", bilingual: true, ...(n <= 3 ? { def: { or: ["ବୋର୍ଡ ଟପ୍ପର", "NRTS ବୃତ୍ତି", "ଜିଲ୍ଲା ପୁରସ୍କାର"][n - 1]!, en: ["Board Topper", "NRTS Scholar", "District Award"][n - 1]! } } : {}) },
        { key: `ach${n}_detail`, label: `Achiever ${n} detail (class, %, award)`, kind: "text", bilingual: true, ...(n <= 3 ? { def: { or: ["ଦଶମ ଶ୍ରେଣୀ ବୋର୍ଡ ପରୀକ୍ଷା", "ରାଜ୍ୟ ସ୍ତରୀୟ ବୃତ୍ତି ପରୀକ୍ଷା", "ବିଜ୍ଞାନ ମେଳା"][n - 1]!, en: ["Class 10 Board Exam", "State scholarship exam", "Science fair"][n - 1]! } } : {}) },
      ]),
    ],
  },
  {
    id: "app",
    title: "Android app",
    fields: [
      { key: "app_link", label: "App download link (AppGeyser)", kind: "url", def: "" },
    ],
  },
  {
    id: "sections",
    title: "Section headings",
    fields: [
      { key: "stats_title", label: "Number boxes heading", kind: "text", bilingual: true, def: { or: "ଆମ ବିଦ୍ୟାଳୟ ସଂଖ୍ୟାରେ", en: "Our school in numbers" } },
      { key: "highlights_title", label: "Highlight boxes heading", kind: "text", bilingual: true, def: { or: "ସଫଳତାର ଝଲକ", en: "Success Highlights" } },
      { key: "highlights_sub", label: "Highlight boxes sub heading", kind: "text", bilingual: true, def: { or: "କାହିଁକି ଆମ ବିଦ୍ୟାଳୟ ବାଛିବେ", en: "Why families choose us" } },
      { key: "teachers_title", label: "Teachers heading", kind: "text", bilingual: true, def: { or: "ଆମ ନେତୃତ୍ୱ ଓ ଆଚାର୍ଯ୍ୟ ପରିବାର", en: "Our leadership & teachers" } },
      { key: "gallery_title", label: "Gallery heading", kind: "text", bilingual: true, def: { or: "ଚିତ୍ରଶାଳା", en: "Gallery" } },
    ],
  },
  {
    id: "youtube",
    title: "YouTube banner",
    fields: [
      { key: "youtube_title", label: "Heading", kind: "text", bilingual: true, def: { or: "ଆମ YouTube ଚ୍ୟାନେଲ୍", en: "Our YouTube Channel" } },
      { key: "youtube_sub", label: "Text", kind: "text", bilingual: true, def: { or: "ବିଦ୍ୟାଳୟର କାର୍ଯ୍ୟକ୍ରମ, ଉତ୍ସବ ଓ ଶିକ୍ଷା ଭିଡିଓ ଦେଖନ୍ତୁ", en: "Watch school events, festivals and learning videos" } },
      { key: "youtube_url", label: "Channel link", kind: "url", def: "https://youtube.com/@ssvmsankhula8541" },
      { key: "youtube_image", label: "Banner photo", kind: "image" },
    ],
  },
  {
    id: "birthday",
    title: "Birthday wishes",
    fields: [
      { key: "dob_message", label: "Wish message", kind: "textarea", bilingual: true, def: { or: "ଜନ୍ମଦିନର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା! ମା ସରସ୍ୱତୀଙ୍କ ଆଶୀର୍ବାଦ ସଦା ତୁମ ସହିତ ରହୁ।", en: "Happy Birthday! May Maa Saraswati bless you always." } },
    ],
  },
  {
    id: "fees",
    title: "Fees & PhonePe",
    fields: [
      { key: "upi_id", label: "UPI ID", kind: "text", def: "9658122158@paytm" },
      { key: "upi_name", label: "Account holder name", kind: "text", def: "Pramod Kumar Pati" },
      { key: "fee_note", label: "Note on fee page", kind: "textarea", bilingual: true, def: { or: "ଫିସ୍ ପ୍ରତି ମାସ ୧୦ ତାରିଖ ପୂର୍ବରୁ ଦିଅନ୍ତୁ। ପେମେଣ୍ଟ ପରେ ସ୍କ୍ରିନସଟ୍ ଅପଲୋଡ୍ କରନ୍ତୁ।", en: "Please pay fees before the 10th of every month and upload the payment screenshot." } },
    ],
  },
  {
    id: "contact",
    title: "Contact & footer",
    fields: [
      { key: "contact_phone", label: "Phone", kind: "text", def: "9658122158" },
      { key: "contact_email", label: "Email", kind: "text", def: "" },
      { key: "school_address", label: "School address", kind: "textarea", bilingual: true, def: { or: "ସଂଖୁଳା, ଭଦ୍ରକ, ଓଡ଼ିଶା", en: "Sankhula, Bhadrak, Odisha" } },
      { key: "footer_about", label: "Footer text", kind: "textarea", bilingual: true, def: { or: "ଭାରତୀୟ ସଂସ୍କୃତି ଓ ମୂଲ୍ୟବୋଧ ଆଧାରିତ ଶିକ୍ଷା ପାଇଁ ସମର୍ପିତ।", en: "Dedicated to education grounded in Indian culture and values." } },
      { key: "map_url", label: "Google Maps link", kind: "url", def: "" },
    ],
  },
];

export const ALL_FIELDS = CONTENT_GROUPS.flatMap((g) => g.fields);
export const IMAGE_KEYS = ALL_FIELDS.filter((f) => f.kind === "image").map((f) => f.key);

/** Every storage key a field uses. */
export function storageKeys(f: ContentField) {
  return f.bilingual ? [`${f.key}_or`, `${f.key}_en`] : [f.key];
}

/** Read a field for the current language: saved value first, then the other language, then the default. */
export function readContent(content: Record<string, string>, key: string, lang: "or" | "en") {
  const f = ALL_FIELDS.find((x) => x.key === key);
  if (f?.bilingual) {
    const own = content[`${key}_${lang}`];
    if (own && own.trim()) return own;
    const def = typeof f.def === "object" ? f.def[lang] : "";
    if (def) return def;
    return content[`${key}_${lang === "or" ? "en" : "or"}`] ?? "";
  }
  const v = content[key];
  if (v && v.trim()) return v;
  return typeof f?.def === "string" ? f.def : "";
}
