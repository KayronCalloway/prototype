import * as React from "react"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover"
import { ChevronDownIcon, CompassIcon, XIcon } from "lucide-react"
import { Button, buttonClass, Modal } from "@/components/ui"
import { PlumbTile } from "@/components/brand"
import { useStore, type View } from "@/store"

const viewHints: Record<Exclude<View, "review">, string> = {
  inbox: "Open the Checkout review.",
  rules: "See what the rules allow and where.",
  history: "Select a version to see what changed.",
  tools: "A connection does not mean a screen was checked.",
}

/** Optional help lives above the app, not in the decision flow. */
export function GuideBar() {
  const { state, dispatch } = useStore()
  const selected = state.issues.find((issue) => issue.id === state.selectedIssueId)
  const hint = state.view !== "review" ? viewHints[state.view]
    : selected && selected.status !== "open" ? "Check the result before moving on."
    : "Select a flag to compare it with its rule."

  return (
    <section aria-label="Walkthrough" data-agent-hidden className="flex min-h-8 min-w-0 items-center gap-3 rounded-full bg-surface pr-1 pl-3.5 shadow-panel max-md:min-h-9 max-md:gap-2 max-md:py-1 max-md:pl-3">
      <CompassIcon className="size-4 shrink-0 text-ink" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-snug font-medium">{hint}</p>
      <Popover>
        <PopoverTrigger className={buttonClass("ghost", "sm", "shrink-0 rounded-full text-muted data-open:bg-paper-2 data-open:text-ink")}>
          Review guide <ChevronDownIcon aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent
          data-agent-hidden
          side="bottom"
          align="end"
          sideOffset={8}
          className="z-50 w-[336px] max-w-[calc(100vw-24px)] rounded-xl bg-surface p-4 shadow-pop motion-safe:transition-opacity motion-safe:duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0"
        >
          <PopoverTitle className="section-label">Review guide</PopoverTitle>
          <div className="mt-3 space-y-3 leading-snug">
            <div>
              <p className="font-medium">Find the evidence</p>
              <p className="mt-1 text-muted">Choose a pin or flag. The inspector shows the finding and the rule it was checked against.</p>
            </div>
            <div className="border-t border-line pt-3">
              <p className="font-medium">Choose what changes</p>
              <dl className="mt-1.5 space-y-1.5">
                <div><dt className="inline font-medium">Fix to match</dt><dd className="inline text-muted">: update the preview.</dd></div>
                <div><dt className="inline font-medium">Allow here</dt><dd className="inline text-muted">: keep the difference on this screen.</dd></div>
                <div><dt className="inline font-medium">Make it a rule</dt><dd className="inline text-muted">: draft a reusable rule for review.</dd></div>
              </dl>
              <p className="mt-2 text-muted">If a finding is wrong, you can report it.</p>
            </div>
            <div className="border-t border-line pt-3">
              <p className="font-medium">Check the result</p>
              <p className="mt-1 text-muted">Undo a local decision in Review. If you saved a rule, see it in History.</p>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon" aria-label="Hide walkthrough" className="size-6 shrink-0 rounded-full" onClick={() => dispatch({ type: "guide", patch: { visible: false } })}>
        <XIcon aria-hidden="true" />
      </Button>
    </section>
  )
}

export function GuideButton() {
  const { state, dispatch } = useStore()
  return (
    <Button data-agent-hidden variant="ghost" size="sm" className="text-ink-2 hover:bg-surface/60" onClick={() => dispatch({ type: "guide", patch: state.guide.introduced ? { visible: true } : { intro: true } })}>
      <CompassIcon aria-hidden="true" /> Walkthrough
    </Button>
  )
}

export function GuideIntro() {
  const { state, dispatch } = useStore()
  const dismiss = (visible: boolean) => dispatch({ type: "guide", patch: { intro: false, introduced: true, visible } })
  return (
    <Modal
      open={state.guide.intro}
      onOpenChange={(o) => !o && dismiss(false)}
      title="Walk through Checkout"
      description="A sample project for IDSN 523. No tools or teammates are contacted."
      className="max-w-[500px]"
    >
      <div className="mb-5 flex gap-3.5 rounded-lg bg-paper p-4 shadow-hairline">
        <PlumbTile size={52} />
        <p className="leading-relaxed text-ink-2">
          You're <span className="font-semibold text-ink">Amber</span>, the designer reviewing Jordan's Checkout from Lovable against the Acme Commerce design system.
        </p>
      </div>
      <p className="mb-6 leading-relaxed text-muted">The guide helps you find evidence and understand your choices. You can hide it at any time.</p>
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={() => dismiss(false)}>Explore on my own</Button>
        <Button variant="primary" onClick={() => dismiss(true)}>Start the walkthrough</Button>
      </div>
    </Modal>
  )
}

export function useIsSmallScreen() {
  const query = "(max-width: 1023px)"
  const [small, setSmall] = React.useState(() => typeof window !== "undefined" && window.matchMedia(query).matches)
  React.useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setSmall(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return small
}

export function SmallScreenNotice({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-paper p-6">
      <div className="max-w-sm text-center">
        <PlumbTile size={64} className="mx-auto mb-5" />
        <h1 className="font-display text-title font-bold tracking-[-0.01em]">Plumb is a desktop app</h1>
        <p className="mt-2 leading-relaxed text-muted">Designers review drift at their desk, next to the tools that make it. Open this link on a laptop for the full walkthrough.</p>
        <Button variant="secondary" className="mt-6" onClick={onContinue}>
          Continue anyway
        </Button>
      </div>
    </div>
  )
}
