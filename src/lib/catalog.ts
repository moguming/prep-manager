import { gangnamSections } from "@/data/gangnamItems"
import { cheongjigiSections } from "@/data/cheongjigiItems"
import { supabase } from "@/lib/supabase"

export const stores = ["gangnam", "cheongjigi"] as const
export type Store = (typeof stores)[number]
export type Item =
  | { type: "check"; name: string }
  | { type: "quantity"; name: string }
  | { type: "empty" }
export type Section = { title: string; items: Item[] }

export const storeLabels = { gangnam: "강남점", cheongjigi: "청지기" }

export function defaultSections(store: Store): Section[] {
  const sections = store === "gangnam" ? gangnamSections : cheongjigiSections
  return sections.map(({ title, items }) => ({ title, items: [...items] }))
}

export async function readCatalog(store: Store) {
  const { data, error } = await supabase.from("prep_catalogs")
    .select("sections, version").eq("store", store).maybeSingle()

  if (error) throw error
  return data
    ? { sections: data.sections as Section[], version: data.version as number }
    : { sections: defaultSections(store), version: 0 }
}
