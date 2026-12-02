import * as React from "react"
import { ArrowRightIcon, InboxIcon } from "lucide-react"
import { Badge, Button, EmptyState, Segmented } from "@/components/ui"
import { Page, ToolTile } from "@/components/shell"
import { SYSTEM_NAME, screenReview, screens, toolName } from "@/data"
import { useStore } from "@/store"
import { cn } from "@/lib/utils"

type Filter = "all" | "open" | "reviewed" | "unchecked"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Needs review" },
  { value: "reviewed", label: "Reviewed" },
  { value: "unchecked", label: "Unchecked" },
]

export function Inbox() {
  const { state, dispatch } = useStore()
  const [filter, setFilter] = React.useState<Filter>("all")
  const rows = screens.map((screen) => {
    const review = screenReview(screen, state.issues)
    const category = review.status === "exceptions" || review.status === "match" ? "reviewed" : review.status
    return { screen, review, category }
  })
  const count = (value: Filter) => rows.filter((row) => value === "all" || row.category === value).length
  const ready = count("open")
  const visible = rows.filter((row) => filter === "all" || row.category === filter)

  return (
    <Page title="Inbox" description={ready ? `${ready} ${ready === 1 ? "screen needs" : "screens need"} your review.` : "No screens are waiting for your review."}>
      <section aria-labelledby="screen-queue">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="screen-queue" className="section-label">Screens</h2>
          <Segmented label="Filter screens" value={filter} onChange={setFilter} options={FILTERS.map((item) => ({ ...item, count: count(item.value) }))} />
        </div>
        {visible.length === 0 ? (
          <div className="rounded-xl bg-surface shadow-panel">
            <EmptyState icon={InboxIcon} title="No screens in this view" body="Choose All to see the full list." />
          </div>
        ) : (
          <ul aria-label="Screens" className="divide-y divide-line rounded-xl bg-surface shadow-panel">
            {visible.map(({ screen, review }) => {
              const isCheckout = screen.id === "checkout"
              const isOpen = review.status === "open"
              const isOffline = state.tools.some((tool) => tool.id === screen.tool && !tool.connected)
              const tone = isOpen ? "drift" : review.status === "match" || review.status === "reviewed" ? "ok" : "neutral"
              return (
                <li key={screen.id} className={cn("grid min-h-[76px] grid-cols-[auto_minmax(0,1fr)_minmax(154px,auto)_112px] items-center gap-x-4 px-5 py-3 max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-0.5 max-md:px-3", isOpen && "min-h-[100px]")}>
                  <ToolTile id={screen.tool} className={cn("size-9 text-ui max-md:row-span-2", isOpen && "size-11 max-md:size-9")} />
                  <div className="min-w-0">
                    <h3 className={cn("text-body font-medium", isOpen && "font-display text-title font-bold tracking-tight")}>{screen.name}</h3>
                    <p className="text-caption text-muted">{screen.author} in {toolName(screen.tool)}</p>
                  </div>
                  <div className="min-w-0 max-md:col-start-2 max-md:row-start-2">
                    <Badge tone={tone} dot className="h-auto whitespace-normal">{review.label}</Badge>
                    {review.status === "sample" && review.open > 0 && <p className="mt-0.5 text-caption text-muted">{review.open} sample {review.open === 1 ? "flag" : "flags"}</p>}
                    {review.status === "unchecked" && isOffline && <p className="mt-0.5 text-caption text-muted">{toolName(screen.tool)} is offline</p>}
                  </div>
                  <div className="flex justify-end max-md:col-start-3 max-md:row-span-2 max-md:row-start-1">
                    {isCheckout && <Button variant={isOpen ? "primary" : "secondary"} size="lg" aria-label={isOpen ? "Review Checkout" : "View Checkout review"} onClick={() => dispatch({ type: "openScreen", screenId: screen.id })}>
                      {isOpen ? "Review" : "View review"} <ArrowRightIcon aria-hidden="true" />
                    </Button>}
                    {review.status === "unchecked" && isOffline && <Button variant="ghost" onClick={() => dispatch({ type: "go", view: "tools" })}>Open Tools</Button>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap justify-between gap-x-5 gap-y-1 font-mono text-micro text-muted">
          <span>{SYSTEM_NAME} · v{state.systemVersion}</span>
          <span>Sample screens · Changes stay in this session</span>
        </div>
      </section>
    </Page>
  )
}
