"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Plus, Minus, ArrowLeft } from "lucide-react"

import { useCatalog } from "@/lib/useCatalog"
import { supabase } from "@/lib/supabase"

const getKoreaNow = () => {
  return new Date(
    new Date().toLocaleString("en-US", {
      timeZone: "Asia/Seoul",
    })
  )
}

export default function GangnamPage() {
  const router = useRouter()
  const { sections, status } = useCatalog("gangnam")

  const [checkedItems, setCheckedItems] = useState<string[]>([])
  const [quantityItems, setQuantityItems] = useState<Record<string, number>>({})

  const toggleCheck = (name: string) => {
    setCheckedItems((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name]
    )
  }

  const increaseQuantity = (name: string) => {
    setQuantityItems((prev) => ({
      ...prev,
      [name]: (prev[name] || 0) + 1,
    }))
  }

  const decreaseQuantity = (name: string) => {
    setQuantityItems((prev) => ({
      ...prev,
      [name]: Math.max((prev[name] || 0) - 1, 0),
    }))
  }


  const getSessionKey = () => {
    const now = getKoreaNow()
    const hour = now.getHours()
    const date = new Date(now)

    // 20시 이후 저장은 다음날 점심 준비물
    if (hour >= 20) {
      date.setDate(date.getDate() + 1)
    }

    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, "0")
    const dd = String(date.getDate()).padStart(2, "0")

    const session =
      hour >= 13 && hour < 20
        ? "dinner"
        : "lunch"

    return `${yyyy}-${mm}-${dd}-${session}`
  }

  const saveData = async () => {
    if (status !== "ready") return
    const sessionKey = getSessionKey()

    const rows = sections.flatMap((section) =>
      section.items
        .filter((item) => item.type !== "empty")
        .map((item) => {
          if (item.type === "check") {
            return {
              store: "gangnam",
              session_key: sessionKey,
              item_name: item.name,
              checked: checkedItems.includes(item.name),
              quantity: 0,
            }
          }

          return {
            store: "gangnam",
            session_key: sessionKey,
            item_name: item.name,
            checked: false,
            quantity: quantityItems[item.name] || 0,
          }
        })
    )

    const { error: insertError } = await supabase
      .from("prepare_logs")
      .insert(rows)

    if (insertError) {
      console.log(insertError)
      alert("저장 실패")
      return
    }
    setCheckedItems([])
    setQuantityItems({})

    alert("저장 완료!")
  }

  return (
    <main className="min-h-screen bg-stone-100 p-3">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push("/")}
              className="
                w-10 h-10 rounded-full bg-white shadow-sm
                flex items-center justify-center
              "
            >
              <ArrowLeft size={22} />
            </button>

            <div>
              <h1 className="text-2xl font-bold">강남점 준비물</h1>
              {/* <p className="mt-1 text-xs text-stone-500">
                준비된 항목을 눌러 체크해주세요
              </p> */}
            </div>
          </div>

          <button
            onClick={saveData}
            disabled={status !== "ready"}
            className="
              h-10 px-4 rounded-xl
              bg-black text-white
              text-sm font-bold shadow-sm
            "
          >
            저장
          </button>
        </div>

        {status === "loading" && <p role="status">목록을 불러오는 중입니다.</p>}
        {status === "error" && (
          <p role="alert">목록을 불러오지 못했습니다. <button className="underline" onClick={() => window.location.reload()}>다시 시도</button></p>
        )}
        <div className="flex flex-col gap-5">

          {sections.map((section) => (

            <div key={section.title}>

              <h2 className="mb-2 text-lg font-bold text-stone-700">
                {section.title}
              </h2>

              <div className="grid grid-cols-5 gap-2">

                {section.items.map((item, index) => {

                  if (item.type === "empty") {
                    return <div key={"empty-" + index} />
                  }

                  if (item.type === "check") {

                    const checked =
                      checkedItems.includes(item.name)

                    return (
                      <button
                        key={item.name}
                        onClick={() => toggleCheck(item.name)}
                        className={`
                          min-h-[40px] rounded-xl p-1
                          flex flex-col items-center justify-center gap-1
                          text-[15px] font-bold shadow-sm transition
                          ${
                            checked
                              ? "bg-green-500 text-white"
                              : "bg-white text-black"
                          }
                        `}
                      >

                        <span className="text-center leading-tight">
                          {item.name}
                        </span>

                        {/* {checked ? (
                          <Check size={20} strokeWidth={3} />
                        ) : (
                          <span className="h-5" />
                        )} */}

                      </button>
                    )
                  }

                  const quantity =
                    quantityItems[item.name] || 0

                  return (
                    <div
                      key={item.name}
                      className="
                        min-h-[10px] rounded-xl bg-white p-1
                        flex flex-col items-center justify-center gap-1
                        shadow-sm
                      "
                    >

                      <span className="
                        text-center text-[15px] font-bold leading-tight
                      ">
                        {item.name}
                      </span>

                      <div className="flex items-center gap-1">

                        <button
                          onClick={() =>
                            decreaseQuantity(item.name)
                          }
                          className="
                            w-6 h-6 rounded-full bg-stone-200
                            flex items-center justify-center
                          "
                        >
                          <Minus size={14} />
                        </button>

                        <span className="
                          w-5 text-center text-base font-bold
                        ">
                          {quantity}
                        </span>

                        <button
                          onClick={() =>
                            increaseQuantity(item.name)
                          }
                          className="
                            w-6 h-6 rounded-full bg-black text-white
                            flex items-center justify-center
                          "
                        >
                          <Plus size={14} />
                        </button>

                      </div>

                    </div>
                  )
                })}

              </div>

            </div>

          ))}

        </div>
      </div>
    </main>
  )
}