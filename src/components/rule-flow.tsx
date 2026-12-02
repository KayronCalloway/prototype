import * as React from "react"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Textarea } from "@ui-sdk/react/textarea"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, XIcon } from "lucide-react"
import { Button, buttonClass, dialogBackdrop, dialogContent, fieldLabel, inputClass, textareaClass } from "@/components/ui"
import { SYSTEM_NAME, getRuleProposal, scopedRuleValue, type RuleProposal } from "@/data"
import { REVIEW_RESULT_ID } from "@/actions"
import { useStore } from "@/store"
import { cn } from "@/lib/utils"

const BODY = "min-h-0 overflow-y-auto px-7 pb-5 max-md:px-4"

export function RuleFlow() {
  const { state, dispatch } = useStore()
  const flow = state.flow
  const issue = state.issues.find((i) => i.id === flow?.issueId)
  const proposal = issue && getRuleProposal(issue, state.rules, flow?.scope)
  const title = React.useRef<HTMLHeadingElement>(null)
  const step = flow?.step
  const open = !!flow?.open

  React.useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true })
  }, [open, step])

  return (
    <Dialog open={open} onOpenChange={(o) => !o && dispatch({ type: "closeFlow" })}>
      <DialogBackdrop className={dialogBackdrop} />
      <DialogContent initialFocus="content" finalFocus={`#${REVIEW_RESULT_ID}`} className={cn(dialogContent, "top-[max(16px,7dvh)] flex max-h-[86dvh] max-w-[620px] flex-col overflow-hidden p-0")}>
        {flow && proposal && issue && <>
          <DialogClose aria-label="Close" className={buttonClass("ghost", "icon", "absolute top-3 right-3 z-10")}><XIcon aria-hidden="true" /></DialogClose>
          <header className="shrink-0 px-7 pt-5 pr-14 pb-4 max-md:px-4 max-md:pr-14">
            <p className="section-label">{step === "publish" ? `${SYSTEM_NAME} · v${flow.publishedVersion}` : step === "define" ? "1 of 2 · Draft" : "2 of 2 · Review"}</p>
            <DialogTitle ref={title} tabIndex={-1} className="mt-1 font-display text-display leading-tight font-bold tracking-tight focus-visible:outline-none">
              {step === "define" ? "Make it a rule" : step === "impact" ? "Review the change" : "Rule saved"}
            </DialogTitle>
            {step === "define" && <DialogDescription className="mt-1 text-caption text-muted">From the flag “{issue.title}”</DialogDescription>}
          </header>
          {step === "define" && <Define proposal={proposal} />}
          {step === "impact" && <Impact proposal={proposal} />}
          {step === "publish" && <Receipt proposal={proposal} />}
        </>}
      </DialogContent>
    </Dialog>
  )
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-paper/50 px-7 py-3 max-md:px-4">{children}</div>
}

function Define({ proposal }: { proposal: RuleProposal }) {
  const { state, dispatch } = useStore()
  const flow = state.flow!
  const [tried, setTried] = React.useState(false)
  const why = React.useRef<HTMLTextAreaElement>(null)
  const whyInvalid = tried && !flow.why.trim()
  const options = [
    { value: "checkout", label: "Checkout screens only", description: proposal.shapeScopes?.checkout.description ?? "Other screens keep their current rules." },
    { value: "everywhere", label: "Everywhere", description: proposal.shapeScopes?.everywhere.description ?? "Allow this on all screens." },
  ] as const
  const review = () => {
    const reason = why.current?.value ?? flow.why
    if (!reason.trim()) {
      setTried(true)
      why.current?.focus()
      return
    }
    dispatch({ type: "updateFlow", patch: { why: reason, step: "impact" } })
  }
  return (
    <>
      <div className={cn(BODY, "grid gap-4")}>
        <Field className="grid gap-1.5">
          <FieldLabel className={fieldLabel}>Rule name</FieldLabel>
          <Input className={inputClass} defaultValue={flow.name} onValueChange={(v) => dispatch({ type: "updateFlow", patch: { name: String(v) } })} />
        </Field>
        <Field invalid={whyInvalid} className="grid gap-1.5">
          <FieldLabel className={fieldLabel}>Why this is the right call</FieldLabel>
          <Textarea ref={why} rows={2} className={textareaClass} defaultValue={flow.why} onValueChange={(v) => dispatch({ type: "updateFlow", patch: { why: String(v) } })} />
          {whyInvalid ? <FieldError match className="text-caption text-drift-ink">Give a reason for this change.</FieldError>
            : <FieldDescription className="text-caption text-muted">Required. The reason is saved with the rule.</FieldDescription>}
        </Field>
        <Field className="grid gap-2">
          <FieldLabel className={fieldLabel}>Where it applies</FieldLabel>
          <RadioGroup value={flow.scope} onValueChange={(value) => {
            if (value === "checkout" || value === "everywhere") dispatch({ type: "updateFlow", patch: { scope: value } })
          }} className="grid grid-cols-2 gap-2 max-md:grid-cols-1">
            {options.map(({ value, label, description }) => (
              <label key={value} className="flex min-h-12 cursor-pointer gap-2.5 rounded-lg border border-line-strong p-3 hover:bg-paper/60 has-data-checked:border-ink has-data-checked:bg-paper/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
                <Radio value={value} className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-edge bg-surface data-checked:border-ink data-checked:bg-ink">
                  <RadioIndicator className="size-1.5 rounded-full bg-paper" />
                </Radio>
                <span className="leading-snug"><span className="block font-medium">{label}</span><span className="mt-0.5 block text-caption text-muted">{description}</span></span>
              </label>
            ))}
          </RadioGroup>
        </Field>
      </div>
      <Footer>
        <Button variant="ghost" size="lg" onClick={() => dispatch({ type: "closeFlow" })}>Cancel</Button>
        <Button variant="primary" size="lg" onClick={review}>Review impact <ArrowRightIcon aria-hidden="true" /></Button>
      </Footer>
    </>
  )
}

function Impact({ proposal }: { proposal: RuleProposal }) {
  const { state, dispatch } = useStore()
  const flow = state.flow!
  const next = state.systemVersion + 1
  const permission = scopedRuleValue(proposal, flow.scope)
  const example = proposal.shapeScopes?.[flow.scope].example
  return (
    <>
      <div className={BODY}>
        <p className="text-ui text-muted">Jordan's screen is unchanged. No tools or teammates will be notified.</p>
        <dl role="group" aria-label="Proposed rule changes" className="my-4 divide-y divide-line rounded-lg bg-paper/70 px-4 shadow-hairline">
          <div className="grid grid-cols-[74px_minmax(0,1fr)] gap-3 py-3">
            <dt className="section-label">Keep</dt>
            <dd className="break-words text-ink-2">{proposal.baseline}</dd>
          </div>
          <div className="grid grid-cols-[74px_minmax(0,1fr)] gap-3 py-3">
            <dt className="section-label">Add</dt>
            <dd className="min-w-0">
              <div className="text-heading leading-snug font-semibold break-words">{permission}</div>
              <div className="mt-0.5 text-caption break-words text-muted">{flow.name.trim() || proposal.name}</div>
            </dd>
          </div>
          <div className="grid grid-cols-[74px_minmax(0,1fr)] gap-3 py-3">
            <dt className="section-label">Reason</dt>
            <dd className="break-words whitespace-pre-wrap text-ink-2">{flow.why.trim()}</dd>
          </div>
        </dl>
        {example && <p className="leading-relaxed text-ink-2">{example}</p>}
        <p className="mt-3 text-caption text-muted">You can revert the latest version in History.</p>
      </div>
      <Footer>
        <Button variant="ghost" size="lg" onClick={() => dispatch({ type: "updateFlow", patch: { step: "define" } })}><ArrowLeftIcon aria-hidden="true" /> Back</Button>
        <Button variant="primary" size="lg" data-agent-confirm={`publish ${SYSTEM_NAME} v${next} with this rule: ${permission}`} onClick={() => dispatch({ type: "publish" })}>
          Approve and publish v{next}
        </Button>
      </Footer>
    </>
  )
}

function Receipt({ proposal }: { proposal: RuleProposal }) {
  const { state, dispatch } = useStore()
  const flow = state.flow!
  return (
    <>
      <section aria-label="Publishing details" tabIndex={0} className={cn(BODY, "focus-visible:-outline-offset-2")}>
        <div className="rounded-lg bg-paper/60 p-4 shadow-hairline">
          <div className="flex items-start gap-2.5">
            <CheckIcon className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden="true" />
            <p className="min-w-0 text-body leading-relaxed font-semibold break-words">
              {proposal.value}. Applies to {flow.scope === "everywhere" ? "every screen" : "checkout screens only"}. The flag is resolved.
            </p>
          </div>
          <p className="mt-2 text-caption leading-snug text-muted">Saved for this session. No tools or teammates were notified.</p>
        </div>
        <p className="mt-4 leading-relaxed break-words text-ink-2">{flow.name}</p>
      </section>
      <Footer>
        <Button variant="ghost" size="lg" className="max-md:px-2.5" onClick={() => { dispatch({ type: "closeFlow" }); dispatch({ type: "go", view: "history", historyVersion: flow.publishedVersion }) }}>View in history</Button>
        <Button variant="primary" size="lg" className="max-md:px-2.5" onClick={() => dispatch({ type: "closeFlow" })}>Back to Checkout</Button>
      </Footer>
    </>
  )
}
