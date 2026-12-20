export function pageHead(title: string, description: string) {
  return { meta: [{ title: `${title} — SSVM Sankhula` }, { name: "description", content: description }, { property: "og:title", content: `${title} — SSVM Sankhula` }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
}