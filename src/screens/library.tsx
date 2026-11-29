import * as React from "react"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog"
import { Timeline, TimelineConnector, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "@ui-sdk/react/timeline"
import { toast } from "@ui-sdk/react/toast"
import { PlugZapIcon, RotateCcwIcon } from "lucide-react"
import { Badge, Button, buttonClass, dialogBackdrop, dialogContent, Segmented } from "@/components/ui"
import { Page, ToolTile } from "@/components/shell"
import { STARTING_VERSION, SYSTEM_NAME, type Rule } from "@/data"
import { useStore } from "@/store"
import { cn } from "@/lib/utils"

type Cat = "all" | Rule["category"]
const RULE_COLS = "grid grid-cols-[104px_minmax(0,1fr)_minmax(0,1.15fr)_96px] gap-x-6"

export function Rules() {
  const { state } = useStore()
  const [cat, setCat] = React.useState<Cat>("all")
  const cats: Cat[] = ["all", "Color", "Shape", "Type", "Components", "Content"]
  const rows = state.rules.filter((r) => cat === "all" || r.category === cat)

  return (
    <Page
      title="Rules"
      description={`${SYSTEM_NAME} v${state.systemVersion}. See what each rule allows and why.`}
    >
      <div className="mb-3">
        <Segmented<Cat>
          label="Filter rules by category"
          value={cat}
          onChange={setCat}
          options={cats.map((c) => ({ value: c, label: c === "all" ? "All" : c, count: c === "all" ? state.rules.length : state.rules.filter((r) => r.category === c).length }))}
        />
      </div>
      <div className="overflow-hidden rounded-xl bg-surface shadow-panel">
        <div className={cn(RULE_COLS, "section-label h-9 items-center border-b border-line px-4")}>
          <span>Category</span>
          <span>Rule</span>
          <span>Why</span>
          <span className="text-right">Applies to</span>
        </div>
        {rows.map((r, idx) => (
          <div key={r.id} className={cn(RULE_COLS, "items-start px-4 py-4", idx > 0 && "border-t border-line", r.isNew && "bg-ok-soft/50")}>
            <span className="text-caption text-muted">{r.category}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-medium">
                <span className="min-w-0 wrap-anywhere">{r.name}</span>
                {r.isNew && <Badge tone="ok" dot>New</Badge>}
              </div>
              <div className="mt-1 font-mono text-small wrap-anywhere text-muted">{r.value}</div>
            </div>
            <p className="min-w-0 leading-relaxed wrap-anywhere text-ink-2">{r.why}</p>
            <div className="text-right">
              <div>{r.scope}</div>
              <div className="mt-0.5 font-mono text-small text-muted">v{r.version}</div>
            </div>
          </div>
        ))}
      </div>
    </Page>
  )
}

export function History() {
  const { state, dispatch } = useStore()
  const [selected, setSelected] = React.useState(state.historyVersion ?? state.systemVersion)
  const current = state.versions.find((v) => v.version === selected) ?? state.versions[0]
  const latest = state.versions[0]
  const previous = state.versions[1]

  React.useEffect(() => {
    if (!state.versions.some((v) => v.version === selected)) setSelected(state.versions[0]?.version)
  }, [state.versions, selected])

  return (
    <Page title="History" description={`Changes to ${SYSTEM_NAME}. You can revert rules added in this session.`}>
      <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-8">
        <Timeline aria-label="Versions" className="flex flex-col">
          {state.versions.map((v, i) => {
            const active = v.version === current?.version
            return (
              <TimelineItem key={v.version} status={i === 0 ? "current" : "complete"} className="group relative grid grid-cols-[14px_1fr] gap-x-3">
                <TimelineMarker
                  className={cn("relative z-10 mt-[18px] size-2.5 rounded-full ring-4 ring-paper", i === 0 ? "bg-ok" : "border-[1.5px] border-edge bg-paper")}
                />
                <TimelineConnector className="absolute top-8 bottom-[-14px] left-[4.5px] w-px bg-line-strong group-last:hidden" />
                <Button
                  variant="ghost"
                  onClick={() => setSelected(v.version)}
                  aria-pressed={active}
                  className={cn(
                    "mb-1.5 h-auto flex-col items-start gap-1 rounded-lg px-3 py-2.5 text-left font-normal whitespace-normal",
                    active ? "bg-surface text-ink shadow-panel hover:bg-surface" : "text-ink hover:bg-paper-2/60"
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-small text-muted">v{v.version}</span>
                    {i === 0 && <Badge tone="ok" dot>Current</Badge>}
                  </span>
                  <TimelineTitle className="min-w-0 max-w-full leading-snug font-medium wrap-anywhere">{v.summary}</TimelineTitle>
                  <TimelineTime className="text-caption text-muted">
                    {v.author}, {v.when.toLowerCase()}
                  </TimelineTime>
                </Button>
              </TimelineItem>
            )
          })}
        </Timeline>

        {current && (
          <section aria-label={`Changes in v${current.version}`}>
            <div className="mb-3 flex min-h-8 items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-body font-medium">What changed in v{current.version}</h2>
                <p className="text-caption wrap-anywhere text-muted">{current.summary}</p>
              </div>
              {latest && previous && current.version === latest.version && latest.version > STARTING_VERSION && (
                <AlertDialog
                  onOpenChange={(open, details) => {
                    if (open || details.returnValue !== "confirm") return
                    dispatch({ type: "revert", toVersion: previous.version })
                    toast(`Reverted to v${previous.version}`, { description: "The previous rules are active in this session." })
                  }}
                >
                  <AlertDialogTrigger className={buttonClass("secondary", "sm")}>
                    <RotateCcwIcon /> Revert to v{previous.version}
                  </AlertDialogTrigger>
                  <AlertDialogBackdrop className={dialogBackdrop} />
                  <AlertDialogContent initialFocus="content" className={cn(dialogContent, "max-w-md p-6")}>
                    <AlertDialogTitle className="font-display text-[18px] font-bold tracking-[-0.01em]">Revert to v{previous.version}?</AlertDialogTitle>
                    <AlertDialogDescription className="mt-1.5 leading-relaxed text-muted">
                      Restore v{previous.version} in this session. Only flags resolved by rules removed from v{latest.version} reopen. No tools are notified.
                    </AlertDialogDescription>
                    <div className="mt-6 flex justify-end gap-2">
                      <AlertDialogClose className={buttonClass("ghost")}>Cancel</AlertDialogClose>
                      <AlertDialogClose
                        value="confirm"
                        data-agent-confirm={`revert ${SYSTEM_NAME} from v${latest.version} to v${previous.version} in this session`}
                        className={buttonClass("primary")}
                      >
                        Revert system
                      </AlertDialogClose>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
            <div className="overflow-hidden rounded-xl bg-surface shadow-panel font-mono text-caption leading-relaxed">
              {current.diff.map((d, i) => (
                <div
                  key={i}
                  className={cn("flex gap-3 px-4 py-2", d.kind === "add" && "bg-ok-soft text-ok", d.kind === "remove" && "bg-drift-soft text-drift-ink", d.kind === "same" && "text-muted")}
                >
                  <span className="w-2 select-none" aria-hidden="true">
                    {d.kind === "add" ? "+" : d.kind === "remove" ? "−" : " "}
                  </span>
                  <span className="sr-only">{d.kind === "add" ? "Added: " : d.kind === "remove" ? "Removed: " : "Unchanged: "}</span>
                  <span className="min-w-0 break-words">{d.text}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </Page>
  )
}

export function Tools() {
  const { state, dispatch } = useStore()
  return (
    <Page title="Tools" description="Sample tool connections. No data is sent." width="max-w-[760px]">
      <div className="overflow-hidden rounded-xl bg-surface shadow-panel">
        {state.tools.map((t, idx) => (
          <div key={t.id} className={cn("flex min-h-[68px] items-center gap-4 px-4 py-3", idx > 0 && "border-t border-line")}>
            <ToolTile id={t.id} className="size-9 text-ui" />
            <div className="min-w-0 flex-1">
              <div className="text-body font-medium">{t.name}</div>
              <div className="text-caption text-muted">
                {t.connected ? "Available in this session" : "Unavailable in this session"}
              </div>
            </div>
            {t.connected ? (
              <Badge tone="ok" dot>
                Connected
              </Badge>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  dispatch({ type: "setTool", id: t.id, connected: true })
                  toast(`${t.name} reconnected`, { description: "Sample connection updated. No screen was checked." })
                }}
              >
                <PlugZapIcon aria-hidden="true" />
                Reconnect {t.name}
              </Button>
            )}
          </div>
        ))}
      </div>
    </Page>
  )
}
