import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "or" | "en";

const dict = {
  schoolName: { or: "ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର", en: "Saraswati Shishu Vidya Mandir" },
  schoolPlace: { or: "ସଂଖୁଳା, ଭଦ୍ରକ", en: "Sankhula, Bhadrak" },
  motto: { or: "ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ", en: "Sā Vidyā Yā Vimuktaye" },
  home: { or: "ମୁଖ୍ୟ ପୃଷ୍ଠା", en: "Home" },
  notices: { or: "ବିଜ୍ଞପ୍ତି", en: "Notices" },
  gallery: { or: "ଚିତ୍ରଶାଳା", en: "Gallery" },
  exams: { or: "ପରୀକ୍ଷା", en: "Exams" },
  results: { or: "ଫଳାଫଳ", en: "Results" },
  fees: { or: "ଶୁଳ୍କ", en: "Fees" },
  repository: { or: "ପ୍ରଶ୍ନ ଭଣ୍ଡାର", en: "Question Bank" },
  complaints: { or: "ଅଭିଯୋଗ", en: "Complaints" },
  dashboard: { or: "ମୋ ପୃଷ୍ଠା", en: "My Portal" },
  admin: { or: "ପ୍ରଶାସକ", en: "Admin" },
  studentLogin: { or: "ଛାତ୍ର/ଛାତ୍ରୀ ଲଗ୍‌ଇନ୍", en: "Student Login" },
  teacherLogin: { or: "ଆଚାର୍ଯ୍ୟ ଲଗ୍‌ଇନ୍", en: "Teacher Login" },
  overview: { or: "ସ୍କୁଲ୍ ପରିଚୟ", en: "An Overview" },
  dailyShloka: { or: "ଆଜିର ସଂସ୍କୃତ ଶ୍ଲୋକ", en: "Today's Sanskrit Shloka" },
  listen: { or: "ଶୁଣନ୍ତୁ", en: "Listen" },
  meaning: { or: "ଅର୍ଥ", en: "Meaning" },
  leadership: { or: "ଆମ ନେତୃତ୍ୱ", en: "Our Leadership" },
  teachers: { or: "ଆଚାର୍ଯ୍ୟ ପରିବାର", en: "Our Teachers" },
  successHighlights: { or: "ସଫଳତାର ଝଲକ", en: "Success Highlights" },
  youtubeTitle: { or: "ଆମ YouTube ଚ୍ୟାନେଲ୍", en: "Our YouTube Channel" },
  youtubeSub: { or: "ବିଦ୍ୟାଳୟର କାର୍ଯ୍ୟକ୍ରମ, ଉତ୍ସବ ଓ ଶିକ୍ଷା ଭିଡିଓ ଦେଖନ୍ତୁ", en: "Watch school events, festivals and learning videos" },
  subscribe: { or: "ସବସ୍କ୍ରାଇବ୍ କରନ୍ତୁ", en: "Subscribe" },
  birthdays: { or: "ଆଜିର ଜନ୍ମଦିନ", en: "Today's Birthdays" },
  viewAll: { or: "ସବୁ ଦେଖନ୍ତୁ", en: "View all" },
  payWithPhonePe: { or: "PhonePe ଦ୍ୱାରା ଫିସ୍ ଦିଅନ୍ତୁ", en: "Pay fees via PhonePe" },
  poweredBy: { or: "ବିଦ୍ୟା AI ଦ୍ୱାରା ଚାଳିତ", en: "Powered by Vidya AI" },
  loading: { or: "ଲୋଡ୍ ହେଉଛି…", en: "Loading…" },
  phone: { or: "ଫୋନ୍ ନମ୍ବର", en: "Phone Number" },
  dob: { or: "ଜନ୍ମ ତାରିଖ", en: "Date of Birth" },
  password: { or: "ପାସୱାର୍ଡ", en: "Password" },
  verify: { or: "ଯାଞ୍ଚ କରନ୍ତୁ", en: "Verify" },
  login: { or: "ଲଗ୍‌ଇନ୍", en: "Login" },
  name: { or: "ନାମ", en: "Name" },
  className: { or: "ଶ୍ରେଣୀ", en: "Class" },
  fatherName: { or: "ବାପାଙ୍କ ନାମ", en: "Father's Name" },
  motherName: { or: "ମାଆଙ୍କ ନାମ", en: "Mother's Name" },
  bloodGroup: { or: "ରକ୍ତ ବର୍ଗ", en: "Blood Group" },
  subject: { or: "ବିଷୟ", en: "Subject" },
  total: { or: "ମୋଟ", en: "Total" },
  percentage: { or: "ପ୍ରତିଶତ", en: "Percentage" },
  print: { or: "ପ୍ରିଣ୍ଟ କରନ୍ତୁ", en: "Print" },
  submit: { or: "ଦାଖଲ କରନ୍ତୁ", en: "Submit" },
  save: { or: "ସଞ୍ଚୟ କରନ୍ତୁ", en: "Save" },
  weakSubjects: { or: "ଦୁର୍ବଳ ବିଷୟ", en: "Weak Subjects" },
  notifications: { or: "ସୂଚନା", en: "Notifications" },
  noData: { or: "ଏପର୍ଯ୍ୟନ୍ତ କିଛି ନାହିଁ", en: "Nothing here yet" },
  marksStatement: { or: "ଅଙ୍କ ବିବରଣୀ", en: "Marks Statement" },
  startExam: { or: "ପରୀକ୍ଷା ଆରମ୍ଭ କରନ୍ତୁ", en: "Start Exam" },
  loginRequired: { or: "ଏହି ପୃଷ୍ଠା ପାଇଁ ଲଗ୍‌ଇନ୍ ଆବଶ୍ୟକ", en: "Please log in to view this page" },
  welcome: { or: "ସ୍ୱାଗତ", en: "Welcome" },
  contact: { or: "ଯୋଗାଯୋଗ", en: "Contact" },
} as const;

export type TKey = keyof typeof dict;

export const CLASSES: { key: string; or: string; en: string }[] = [
  { key: "aruna", or: "ଅରୁଣ", en: "Aruna" },
  { key: "udaya", or: "ଉଦୟ", en: "Udaya" },
  { key: "kirana", or: "କିରଣ", en: "Kirana" },
  { key: "1", or: "ପ୍ରଥମ ଶ୍ରେଣୀ", en: "Class 1" },
  { key: "2", or: "ଦ୍ୱିତୀୟ ଶ୍ରେଣୀ", en: "Class 2" },
  { key: "3", or: "ତୃତୀୟ ଶ୍ରେଣୀ", en: "Class 3" },
  { key: "4", or: "ଚତୁର୍ଥ ଶ୍ରେଣୀ", en: "Class 4" },
  { key: "5", or: "ପଞ୍ଚମ ଶ୍ରେଣୀ", en: "Class 5" },
  { key: "6", or: "ଷଷ୍ଠ ଶ୍ରେଣୀ", en: "Class 6" },
  { key: "7", or: "ସପ୍ତମ ଶ୍ରେଣୀ", en: "Class 7" },
  { key: "8", or: "ଅଷ୍ଟମ ଶ୍ରେଣୀ", en: "Class 8" },
  { key: "9", or: "ନବମ ଶ୍ରେଣୀ", en: "Class 9" },
  { key: "10", or: "ଦଶମ ଶ୍ରେଣୀ", en: "Class 10" },
];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function className(key: string, lang: Lang) {
  const c = CLASSES.find((x) => x.key === key);
  return c ? c[lang] : key;
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string; tx: (or: string, en: string) => string };
const LangContext = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("or");
  useEffect(() => {
    const saved = window.localStorage.getItem("ssvm_lang");
    if (saved === "en" || saved === "or") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "or" ? "or" : "en";
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("ssvm_lang", l);
  }, []);
  const t = useCallback((k: TKey) => dict[k][lang], [lang]);
  const tx = useCallback((or: string, en: string) => (lang === "or" ? or || en : en || or), [lang]);
  return <LangContext.Provider value={{ lang, setLang, t, tx }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LangProvider");
  return ctx;
}
