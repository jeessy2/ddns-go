import type { UILang } from "./i18n";

const origin = "https://9876000.xyz";

export function website(lang: UILang) {
  return lang === "zh" ? origin : origin + "/en";
}

export function docs(lang: UILang) {
  return website(lang) + "/docs";
}
