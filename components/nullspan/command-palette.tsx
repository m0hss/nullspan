"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

export type PaletteAction = {
  id: string
  label: string
  group: string
  run: () => void
}

type CommandPaletteProps = {
  actions: PaletteAction[]
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CommandPalette({ actions, open: openProp, onOpenChange }: CommandPaletteProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : uncontrolledOpen

  const setOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolve = (prev: boolean) => (typeof next === "function" ? next(prev) : next)
      if (isControlled) {
        onOpenChange?.(resolve(openProp))
      } else {
        setUncontrolledOpen((prev) => {
          const value = resolve(prev)
          onOpenChange?.(value)
          return value
        })
      }
    },
    [isControlled, onOpenChange, openProp],
  )

  const [query, setQuery] = useState("")
  const [highlighted, setHighlighted] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [setOpen])

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setQuery("")
      setHighlighted(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? actions.filter((a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)) : actions
  }, [actions, query])

  // Group the filtered actions
  const grouped = useMemo(() => {
    const map = new Map<string, PaletteAction[]>()
    for (const a of filtered) {
      const list = map.get(a.group) ?? []
      list.push(a)
      map.set(a.group, list)
    }
    return [...map.entries()]
  }, [filtered])

  // Flat list for keyboard nav
  const flat = useMemo(() => filtered, [filtered])

  function runAction(action: PaletteAction) {
    action.run()
    setOpen(false)
    setQuery("")
  }

  function onInputKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setHighlighted((h) => Math.min(h + 1, flat.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setHighlighted((h) => Math.max(h - 1, 0))
    } else if (e.key === "Enter") {
      const action = flat[highlighted]
      if (action) runAction(action)
    }
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-label="Command palette"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-start justify-center pt-8 sm:pt-[15vh]"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="relative w-full max-w-lg mx-4 bg-neutral-900 border border-neutral-700 rounded-lg shadow-2xl overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-neutral-800">
          <span className="text-neutral-500 text-xs font-mono">⌘</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setHighlighted(0)
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Type a command…"
            className="flex-1 bg-transparent text-sm text-white placeholder-neutral-600 font-mono outline-none"
            aria-activedescendant={flat[highlighted] ? `palette-item-${flat[highlighted].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd
            onClick={() => setOpen(false)}
            className="cursor-pointer text-[10px] text-neutral-600 font-mono border border-neutral-700 rounded px-1 py-0.5"
          >
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto py-2">
          {grouped.length === 0 && (
            <div className="px-4 py-6 text-center text-xs text-neutral-500 font-mono tracking-wider">
              NO MATCHES
            </div>
          )}
          {grouped.map(([group, items]) => (
            <div key={group}>
              <div className="px-4 py-1.5 text-[10px] text-neutral-600 font-mono tracking-widest">{group}</div>
              {items.map((action) => {
                const idx = flat.indexOf(action)
                const isHighlighted = idx === highlighted
                return (
                  <button
                    key={action.id}
                    id={`palette-item-${action.id}`}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => runAction(action)}
                    onMouseEnter={() => setHighlighted(idx)}
                    className={`w-full text-left px-4 py-2.5 text-sm font-mono transition-colors ${
                      isHighlighted
                        ? "bg-cyan-500/10 text-cyan-300"
                        : "text-neutral-300 hover:bg-neutral-800"
                    }`}
                  >
                    {action.label}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* Footer hint */}
        <div className="hidden sm:flex items-center gap-3 px-4 py-2 border-t border-neutral-800 text-[10px] text-neutral-600 font-mono">
          <span><kbd className="border border-neutral-700 rounded px-0.5">↑</kbd><kbd className="border border-neutral-700 rounded px-0.5 ml-0.5">↓</kbd> navigate</span>
          <span><kbd className="border border-neutral-700 rounded px-1">↵</kbd> run</span>
          <span><kbd className="border border-neutral-700 rounded px-1">esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
