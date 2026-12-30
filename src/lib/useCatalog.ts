"use client"

import { useEffect, useState } from "react"
import { readCatalog, type Section, type Store } from "./catalog"

export function useCatalog(store: Store) {
  const [sections, setSections] = useState<Section[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    let current = true
    readCatalog(store).then(({ sections }) => {
      if (!current) return
      setSections(sections)
      setStatus("ready")
    }).catch(() => {
      if (current) setStatus("error")
    })
    return () => { current = false }
  }, [store])

  return { sections, status }
}
