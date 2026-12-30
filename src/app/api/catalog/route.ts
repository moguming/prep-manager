import { timingSafeEqual } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import { defaultSections, stores, type Item, type Section, type Store } from "@/lib/catalog"

function validSections(value: unknown, store: Store): value is Section[] {
  const defaults = defaultSections(store)
  return Array.isArray(value) && value.length === defaults.length &&
    value.every((section, index) =>
      section?.title === defaults[index].title &&
      Array.isArray(section.items) && section.items.length <= 150 &&
      section.items.every((item: Item) => item?.type === "empty" ||
        ((item?.type === "check" || (store === "gangnam" && item?.type === "quantity")) &&
          typeof item.name === "string" && item.name === item.name.trim() &&
          item.name.length > 0 && item.name.length <= 60))
    )
}

export async function PUT(request: Request) {
  const password = process.env.PREP_ADMIN_PASSWORD
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!password || !serviceKey) {
    return Response.json({ error: "관리자 설정이 필요합니다." }, { status: 503 })
  }

  const supplied = Buffer.from(request.headers.get("authorization") ?? "")
  const expected = Buffer.from("Bearer " + password)
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ error: "관리 비밀번호가 올바르지 않습니다." }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (!body || !stores.includes(body.store) || !Number.isSafeInteger(body.version) ||
      body.version < 0 || !validSections(body.sections, body.store)) {
    return Response.json({ error: "항목 형식을 확인해주세요." }, { status: 400 })
  }

  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { store, sections, version } = body
  const table = client.from("prep_catalogs")
  const result = version === 0
    ? await table.insert({ store, sections, version: 1 }).select("version").single()
    : await table.update({ sections, version: version + 1 })
      .eq("store", store).eq("version", version).select("version").maybeSingle()

    if (result.error?.code === "23505") {
    return Response.json(
      { error: "다른 기기에서 목록을 변경했습니다. 목록을 다시 열어주세요." },
      { status: 409 }
    )
  }

    if (result.error) {
      return Response.json(
        { error: "목록을 저장하지 못했습니다." },
        { status: 500 }
      )
    }
  
    if (!result.data) {
      return Response.json(
        { error: "다른 기기에서 목록을 변경했습니다. 목록을 다시 열어주세요." },
        { status: 409 }
      )
    }
  
    return Response.json({ version: result.data.version })
  }
