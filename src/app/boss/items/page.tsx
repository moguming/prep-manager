"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import { readCatalog, storeLabels, stores, type Store } from "@/lib/catalog"

export default function CatalogPage() {
  const [store, setStore] = useState<Store>("gangnam")
  const [attempt, setAttempt] = useState(0)
  const [password, setPassword] = useState("")
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof readCatalog>> | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [loadError, setLoadError] = useState(false)
  const [sectionIndex, setSectionIndex] = useState(0)
  const [name, setName] = useState("")
  const [type, setType] = useState<"check" | "quantity">("check")

  useEffect(() => {
    let active = true
    readCatalog(store).then((loaded) => {
      if (active) setCatalog(loaded)
    }).catch(() => {
      if (active) setLoadError(true)
    })
    return () => { active = false }
  }, [store, attempt])

  function changeStore(next: Store) {
    if (next === store || (dirty && !window.confirm("저장하지 않은 변경을 지울까요?"))) return
    setCatalog(null)
    setDirty(false)
    setLoadError(false)
    setMessage("")
    setSectionIndex(0)
    setName("")
    setType("check")
    setStore(next)
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!catalog) return
    const itemName = name.trim()
    if (!itemName) return
    if (catalog.sections.some((section) => section.items.some((item) =>
      item.type !== "empty" && item.name === itemName
    ))) {
      setMessage("이 매장에 같은 이름의 항목이 있습니다.")
      return
    }
    const sections = structuredClone(catalog.sections)
    if (sections[sectionIndex].items.length >= 150) {
      setMessage("이 분류에 항목이 너무 많습니다.")
      return
    }
    sections[sectionIndex].items.push({ name: itemName, type })
    setCatalog({ ...catalog, sections })
    setName("")
    setDirty(true)
    setMessage("")
  }

  function moveItem(section: number, from: number, to: number) {
    if (!catalog) return
    const sections = structuredClone(catalog.sections)
    const items = sections[section].items
    ;[items[from], items[to]] = [items[to], items[from]]
    setCatalog({ ...catalog, sections })
    setDirty(true)
    setMessage("")
  }

  async function save() {
    if (!catalog || !dirty || !password.trim() || saving) return
    setSaving(true)
    setMessage("")
    try {
      const response = await fetch("/api/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + password.trim() },
        body: JSON.stringify({ store, ...catalog }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "목록을 저장하지 못했습니다.")
      setCatalog({ ...catalog, version: result.version })
      setDirty(false)
      setMessage("저장했습니다. 직원이 목록을 다시 열면 변경 사항이 반영됩니다.")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "목록을 저장하지 못했습니다.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-100 p-4 text-stone-900">
      <div className="mx-auto max-w-xl space-y-4">
        <Link href="/boss" className="inline-block py-2 underline">← 사장님 화면</Link>
        <h1 className="text-2xl font-bold">준비물 항목 관리</h1>
        <div className="flex gap-2">
          {stores.map((key) => (
            <button key={key} type="button" aria-pressed={store === key} disabled={saving}
              onClick={() => changeStore(key)}
              className={store === key ? "rounded-xl bg-green-950 px-4 py-3 text-white" : "rounded-xl bg-white px-4 py-3"}>
              {storeLabels[key]}
            </button>
          ))}
        </div>
        {loadError && (
          <div role="alert" className="rounded-xl bg-white p-4">
            목록을 불러오지 못했습니다.
            <button className="ml-3 underline" onClick={() => { setLoadError(false); setAttempt(attempt + 1) }}>
              다시 시도
            </button>
          </div>
        )}
        {!catalog && !loadError && <p role="status">목록을 불러오는 중입니다.</p>}
        {catalog && (
          <fieldset disabled={saving} className="space-y-4">
            <form onSubmit={addItem} className="space-y-3 rounded-xl bg-white p-4">
              <div className="flex flex-wrap gap-3">
                <label className="grid gap-1">
                  분류
                  <select className="rounded-lg border p-2" value={sectionIndex}
                    onChange={(event) => setSectionIndex(Number(event.target.value))}>
                    {catalog.sections.map((section, index) => <option key={section.title} value={index}>{section.title}</option>)}
                  </select>
                </label>
                {store === "gangnam" && (
                  <label className="grid gap-1">
                    입력 방식
                    <select className="rounded-lg border p-2" value={type}
                      onChange={(event) => setType(event.target.value === "quantity" ? "quantity" : "check")}>
                      <option value="check">체크</option>
                      <option value="quantity">수량</option>
                    </select>
                  </label>
                )}
              </div>
              <label className="grid gap-1">
                항목 이름
                <input className="min-w-0 rounded-lg border p-2" required maxLength={60}
                  value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <button className="rounded-lg bg-stone-900 px-4 py-2 text-white">항목 추가</button>
            </form>
            {catalog.sections.map((section, index) => {
              const positions = section.items.flatMap((item, position) => item.type === "empty" ? [] : [position])
              return (
                <section className="rounded-xl bg-white p-4" key={section.title}>
                  <h2 className="font-bold">{section.title}</h2>
                  <ol className="divide-y divide-stone-200">
                    {positions.map((position, order) => {
                      const item = section.items[position]
                      if (item.type === "empty") return null
                      return (
                        <li key={position} className="flex items-center gap-2 py-1">
                          <span className="min-w-0 flex-1 break-words">{item.name}</span>
                          {store === "gangnam" && <span className="text-sm text-stone-500">{item.type === "check" ? "체크" : "수량"}</span>}
                          <button type="button" aria-label={item.name + " 위로"}
                            className="size-11 rounded-lg border disabled:opacity-30" disabled={order === 0}
                            onClick={() => moveItem(index, position, positions[order - 1])}>↑</button>
                          <button type="button" aria-label={item.name + " 아래로"}
                            className="size-11 rounded-lg border disabled:opacity-30" disabled={order === positions.length - 1}
                            onClick={() => moveItem(index, position, positions[order + 1])}>↓</button>
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )
            })}
            <div className="sticky bottom-0 space-y-2 rounded-xl border bg-white p-4 shadow-lg">
              <label className="grid gap-1">
                관리 비밀번호
                <input className="rounded-lg border p-2" type="password" autoComplete="off"
                  value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
              <button type="button" disabled={!dirty || !password.trim() || saving} onClick={save}
                className="w-full rounded-lg bg-green-950 px-4 py-2 text-white disabled:opacity-50">
                {saving ? "저장 중…" : dirty ? "변경 사항 저장" : "저장할 변경 사항 없음"}
              </button>
              {message && <p role="status" className="text-sm">{message}</p>}
            </div>
          </fieldset>
        )}
      </div>
    </main>
  )
}
