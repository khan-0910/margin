"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function IconToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  const opts = [["light", "Paper"], ["dark", "Navy"], ["midnight", "Night"]] as const

  return (
    <div role="radiogroup" aria-label="Theme" className="flex gap-0.5 rounded-xl bg-surface-1 p-1">
      {opts.map(([v, label]) => {
        const on = mounted && theme === v
        return (
          <button
            key={v}
            role="radio"
            aria-checked={on}
            onClick={() => setTheme(v)}
            className={`h-7 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150 ${on ? "bg-blue-500 text-on-accent" : "text-ink-2 hover:text-ink-1"}`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export function DropdownToggle() {
  const { setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className="w-full">
        <Button variant="outline" size="icon">
          Toggle theme
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[90vw]
          sm:w-[630px]
          md:w-[770px]">
        <DropdownMenuItem onClick={() => setTheme("light")}>Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("midnight")}>MidNight</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}