import * as React from "react"
import { flushSync } from "react-dom"
import { Resizable, ResizableHandle, ResizablePanel } from "@ui-sdk/react/resizable"
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox"
import { ArrowRightIcon, FlagIcon, HistoryIcon, RotateCcwIcon } from "lucide-react"
import { Badge, Button } from "@/components/ui"
import { CheckoutMock } from "@/components/checkout-mock"
import { CHECKOUT_EVIDENCE, SYSTEM_NAME, screenReview, screens, type Issue, type Screen } from "@/data"
import { REVIEW_RESULT_ID, useIssueActions } from "@/actions"
import { useStore } from "@/store"
import { cn } from "@/lib/utils"
import { AllowModal, WrongModal } from "@/screens/review-modals"

const STATUS = {
  open: "Open",
  fixed: "Preview fixed",
  allowed: "Allowed here",
  promoted: "Now a rule",
  wrong: "Dismissed",
} satisfies Record<Issue["status"], string>

const CONFIDENCE = { high: "High", medium: "Medium", low: "Low" }

export function Review() {
  const { state, dispatch } = useStore()
  const screen = screens.find((s) => s.id === state.screenId) ?? screens[0]
  const issues = state.issues.filter((i) => i.screenId === screen.id)
  const selected = issues.find((i) => i.id === state.selectedIssueId) ?? null
  const [tab, setTab] = React.useState<string | null>("flags")
  const list = React.useRef<HTMLDivElement>(null)
  const contextTab = React.useRef<HTMLButtonElement>(null)
  const focusInspector = React.useCallback(() => (tab === "context" ? contextTab.current : list.current)?.focus(), [tab])
  const openList = (issueId: string) => {
    flushSync(() => {
      setTab("flags")
      dispatch({ type: "select", issueId })
    })
  }

  React.useEffect(() => {
    if (document.activeElement === document.body) list.current?.focus()
  }, [])

  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">Review {screen.name}</h1>
      <Resizable className="min-h-0 flex-1">
        <ResizablePanel minSize={40} className="relative flex flex-col canvas-grid">
          <div className="absolute top-4 left-5 z-10 section-label">Checkout preview</div>
          <FitToCanvas>
            <CheckoutMock issues={issues} selectedId={selected?.id ?? null} onPin={openList} />
          </FitToCanvas>
        </ResizablePanel>
        <ResizableHandle
          aria-label="Resize inspector"
          className="relative w-px bg-line after:absolute after:inset-y-0 after:-left-1 after:w-2 after:content-[''] focus-visible:z-10 focus-visible:bg-ink data-dragging:bg-ink data-hovering:bg-edge"
        />
        <ResizablePanel defaultSize={40} minSize={32} maxSize={50} className="flex flex-col bg-surface">
          <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
            <TabsList aria-label="Inspector" className="relative flex h-11 shrink-0 items-stretch gap-6 border-b border-line px-5">
              <TabsTab value="flags" className="cursor-pointer px-0.5 font-medium text-muted hover:text-ink data-selected:text-ink">Flags</TabsTab>
              <TabsTab ref={contextTab} value="context" className="cursor-pointer px-0.5 font-medium text-muted hover:text-ink data-selected:text-ink">What Plumb compared</TabsTab>
              <TabsIndicator className="absolute bottom-[-1px] left-(--active-tab-left) h-0.5 w-(--active-tab-width) bg-ink motion-safe:transition-[left,width] motion-safe:duration-150" />
            </TabsList>
            <TabsPanel value="flags" className="min-h-0 flex-1 overflow-y-auto">
              <Listbox
                ref={list}
                aria-label="Flags on this screen"
                value={selected?.id ?? null}
                onValueChange={(value) => typeof value === "string" && flushSync(() => dispatch({ type: "select", issueId: value }))}
                className="mx-2 my-1.5 flex flex-col gap-0.5 p-0.5 focus-visible:outline-offset-0"
              >
                {issues.map((issue, index) => (
                  <ListboxItem key={issue.id} value={issue.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 data-highlighted:bg-paper/70 data-selected:bg-paper data-selected:shadow-hairline">
                    <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-full font-mono text-micro tabular-nums", issue.status === "open" ? "bg-ink text-paper" : "bg-paper-2 text-muted")}>{index + 1}</span>
                    <span className={cn("min-w-0 flex-1 leading-snug", issue.id === selected?.id && "font-medium")}>{issue.reviewCopy?.label ?? issue.title}</span>
                    {issue.status !== "open" && <Badge tone={issue.status === "fixed" || issue.status === "promoted" ? "ok" : "neutral"} dot>{STATUS[issue.status]}</Badge>}
                  </ListboxItem>
                ))}
              </Listbox>
              {selected && <Detail issue={selected} />}
            </TabsPanel>
            <TabsPanel value="context" className="min-h-0 flex-1 overflow-y-auto p-5">
              <h2 className="font-display text-title font-bold tracking-tight">Inputs to the check</h2>
              <dl className="mt-3 divide-y divide-line rounded-lg bg-paper/60 px-3.5 shadow-hairline">
                {[
                  ["Rules used", `${SYSTEM_NAME} v${CHECKOUT_EVIDENCE.version}. The heading finding used v${CHECKOUT_EVIDENCE.headingVersion}.`],
                  ["Screen file", screen.file],
                  ["Checked", `${screen.elementsChecked} elements for color, shape, type and components`],
                ].map(([label, value]) => (
                  <div className="grid grid-cols-[96px_1fr] gap-2 py-3" key={label}>
                    <dt className="text-muted">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-caption text-muted">Copy and images weren't checked. This is a saved sample, not a live scan.</p>
            </TabsPanel>
          </Tabs>
        </ResizablePanel>
      </Resizable>
      <DecisionBar issue={selected} number={selected ? issues.indexOf(selected) + 1 : 0} screen={screen} onFocusInspector={focusInspector} onNext={(id) => { openList(id); list.current?.focus() }} />
      <AllowModal />
      <WrongModal />
    </div>
  )
}

/** Keep the sample at 420px when it fits, and show the scale when it doesn't. */
function FitToCanvas({ children }: { children: React.ReactNode }) {
  const outer = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const [fit, setFit] = React.useState({ scale: 1, w: 0, h: 0 })
  React.useLayoutEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const measure = () => {
      const w = i.offsetWidth
      const h = i.offsetHeight
      if (!w || !h) return
      const scale = Math.min(1, (o.clientWidth - 64) / w, (o.clientHeight - 72) / h)
      setFit({ scale: Math.max(0.3, scale), w, h })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(o)
    observer.observe(i)
    measure()
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={outer} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
      <div className="relative shrink-0" style={fit.w ? { width: fit.w * fit.scale, height: fit.h * fit.scale } : undefined}>
        <div ref={inner} className="absolute top-0 left-0 w-[420px] origin-top-left" style={{ transform: `scale(${fit.scale})` }}>{children}</div>
      </div>
      <span className="absolute right-4 bottom-4 font-mono text-micro text-muted tabular-nums">{Math.round(fit.scale * 100)}%</span>
    </div>
  )
}

function Comparison({ issue }: { issue: Issue }) {
  const { radius, heading } = CHECKOUT_EVIDENCE
  const observed = "var(--off-brand)"
  const sample = (corner: number, color: string, label = "Pay $48.00") => (
    <div className="flex h-8 items-center justify-center text-micro font-semibold text-white" style={{ backgroundColor: color, borderRadius: corner }}>{label}</div>
  )
  const pair = (expected: React.ReactNode, before: React.ReactNode, rule: string, finding: string) => (
    <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-x-4 gap-y-2">
      {[["Rule at check", expected, rule], ["Original finding", before, finding]].map(([label, content, caption], index) => (
        <div className="row-span-3 grid grid-rows-subgrid" key={index}>
          <div className="section-label">{label}</div>
          <div className="self-center">{content}</div>
          <div className="font-mono text-micro leading-snug text-muted">{caption}</div>
        </div>
      ))}
    </div>
  )
  switch (issue.expected) {
    case "radius":
      return pair(sample(radius.standard, observed), sample(radius.observed, observed), `${radius.standard}px corners`, `${radius.observed}px · pill`)
    case "color":
      return pair(<div className="h-8 rounded-md bg-brand" />, <div className="h-8 rounded-md bg-off-brand" />, "Brand 600 · #404DD1", "#1A6FE3")
    case "primary":
      return pair(
        <div className="space-y-1"><div className="grid h-8 place-items-center rounded-lg bg-surface text-micro font-medium shadow-hairline">Apply coupon</div>{sample(radius.observed, observed)}</div>,
        <div className="space-y-1">{sample(radius.standard, observed, "Apply coupon")}{sample(radius.observed, observed)}</div>,
        "One primary action", "Two primary actions",
      )
    case "heading":
      return pair(
        <div className="leading-none font-semibold" style={{ fontSize: heading.standard }}>Aa</div>,
        <div className="leading-none font-semibold" style={{ fontSize: heading.observed }}>Aa</div>,
        `${heading.standard}px in v${CHECKOUT_EVIDENCE.headingVersion}`, `${heading.observed}px on Checkout`,
      )
  }
}

function Detail({ issue }: { issue: Issue }) {
  const { state, dispatch } = useStore()
  const rule = state.rules.find((r) => r.id === issue.ruleId)
  const stale = issue.expected === "heading" && rule && rule.version > CHECKOUT_EVIDENCE.headingVersion
  return (
    <section aria-label={`${issue.title}, details`} className="border-t border-line px-5 pt-3.5 pb-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={issue.status === "open" ? "kicker" : "section-label"}>{issue.status === "open" ? "Drift finding" : STATUS[issue.status]}</span>
        <span className="text-caption text-muted">{CONFIDENCE[issue.confidence]} confidence</span>
      </div>
      <h2 className="mt-1 font-display text-title leading-snug font-bold tracking-tight">{issue.reviewCopy?.headline ?? issue.title}</h2>
      {!issue.reviewCopy && <p className="mt-0.5 text-muted">{issue.found}</p>}
      <div className="mt-3 rounded-lg bg-paper/60 p-3.5 shadow-hairline"><Comparison issue={issue} /></div>
      <p className="mt-3 text-ui leading-relaxed text-ink-2">{issue.why}</p>
      {stale && <p className="mt-1.5 text-ui font-medium">Current scale: v{rule.version} includes Display {CHECKOUT_EVIDENCE.heading.observed}.</p>}

      {rule && (
        <p className="mt-1.5 text-caption text-muted">
          <button type="button" className="cursor-pointer rounded-sm text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink" onClick={() => dispatch({ type: "go", view: "rules" })}>{rule.name}</button>
          {` · v${rule.version}`}
        </p>
      )}
      {issue.note && (
        <div className="mt-3 border-l-2 border-line-strong pl-3">
          <p className="section-label">{issue.status === "wrong" ? "Dismissal reason" : "Exception note"}</p>
          <p className="mt-0.5 wrap-anywhere whitespace-pre-wrap">{issue.note}</p>
        </div>
      )}
    </section>
  )
}

function DecisionBar({ issue, number, screen, onNext, onFocusInspector }: { issue: Issue | null; number: number; screen: Screen; onNext: (id: string) => void; onFocusInspector: () => void }) {
  const { state, dispatch } = useStore()
  const actions = useIssueActions()
  const choiceId = React.useId()
  const result = React.useRef<HTMLDivElement>(null)
  const previous = React.useRef(issue?.status)
  const dialogOpen = !!(state.flow?.open || state.modal)
  const status = issue?.status
  React.useEffect(() => {
    if (dialogOpen) return
    if (status && previous.current !== status && document.activeElement === document.body) {
      if (status === "open") onFocusInspector()
      else result.current?.focus()
    }
    previous.current = status
  }, [status, dialogOpen, onFocusInspector])

  const bar = "shrink-0 border-t border-line bg-surface px-5 py-3 max-md:px-3"
  if (!issue) return <div className={cn(bar, "text-muted")}>Select a flag to review it.</div>
  const decision = `Decision for flag ${number}: ${issue.title}`
  if (issue.status !== "open") {
    const next = state.issues.find((i) => i.screenId === screen.id && i.status === "open")
    const rule = state.rules.find((r) => r.sourceIssueId === issue.id)
    const outcome = screenReview(screen, state.issues)
    const message = {
      fixed: "Only the preview changed.",
      allowed: "This screen only. Your rules stay the same.",
      promoted: `Saved in ${SYSTEM_NAME} v${rule?.version ?? state.systemVersion}. The preview is unchanged.`,
      wrong: "This finding was dismissed. Your rules stay the same.",
    }[issue.status]
    return (
      <section aria-label={decision} className={cn(bar, "flex flex-wrap items-center justify-between gap-3")}>
        <div ref={result} id={REVIEW_RESULT_ID} tabIndex={-1} className="min-w-0 rounded-sm">
          <div className="font-medium">{next ? STATUS[issue.status] : outcome.label}</div>
          <p className="text-caption text-muted">{message}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {issue.status === "promoted" ? (
            <Button variant="ghost" onClick={() => dispatch({ type: "go", view: "history", historyVersion: rule?.version })}><HistoryIcon /> View in history</Button>
          ) : (
            <Button variant="ghost" onClick={() => actions.undo(issue.id)}><RotateCcwIcon aria-hidden="true" /> Undo</Button>
          )}
          <Button variant="primary" size="lg" onClick={() => next ? onNext(next.id) : dispatch({ type: "go", view: "inbox" })}>
            {next ? "Next open flag" : "Back to Inbox"} <ArrowRightIcon aria-hidden="true" />
          </Button>
        </div>
      </section>
    )
  }

  const choices = [
    { id: "fix", label: "Fix to match", description: "Update the preview to match the rule.", run: () => actions.fix(issue.id) },
    { id: "allow", label: "Allow here", description: "Keep on this screen only.", run: () => dispatch({ type: "modal", modal: "allow" }) },
    { id: "rule", label: "Make it a rule", description: "Draft a reusable rule for review.", run: () => dispatch({ type: "startFlow", issueId: issue.id }) },
  ]
  return (
    <section aria-label={decision} className={cn(bar, "flex items-center gap-4 max-md:flex-wrap max-md:gap-2")}>
      <div className="w-36 shrink-0 max-md:flex max-md:w-full max-md:items-baseline max-md:gap-2">
        <div className="section-label shrink-0">Flag {String(number).padStart(2, "0")}</div>
        <p className="mt-0.5 text-caption leading-snug font-medium text-ink-2 max-md:mt-0">{issue.reviewCopy?.decisionLabel ?? issue.reviewCopy?.label ?? issue.title}</p>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-3 gap-2.5 max-md:w-full max-md:flex-auto max-md:gap-1.5">
        {choices.map(({ id, label, description, run }) => (
          <Button key={id} aria-label={label} aria-describedby={`${choiceId}-${id}`} onClick={run} className="h-full min-h-12 min-w-0 flex-col items-start gap-0.5 px-3 py-2 text-left whitespace-normal max-md:px-2">
            <span>{label}</span>
            <span id={`${choiceId}-${id}`} className="text-caption leading-snug font-normal text-muted">{description}</span>
          </Button>
        ))}
      </div>
      <Button variant="ghost" onClick={() => dispatch({ type: "modal", modal: "wrong" })}><FlagIcon /> Report a wrong flag</Button>
    </section>
  )
}
