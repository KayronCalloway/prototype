import * as React from "react"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import { Textarea } from "@ui-sdk/react/textarea"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio"
import { Button, fieldLabel, Modal, textareaClass } from "@/components/ui"
import { REVIEW_RESULT_ID, useIssueActions } from "@/actions"
import { CHECKOUT_EVIDENCE, WRONG_REASONS } from "@/data"
import { useStore } from "@/store"

export function AllowModal() {
  const { state, dispatch } = useStore()
  const actions = useIssueActions()
  const issueId = state.selectedIssueId
  const note = React.useRef<HTMLTextAreaElement>(null)
  const open = state.modal === "allow"
  const close = () => dispatch({ type: "modal", modal: null })
  return (
    <Modal open={open} onOpenChange={(o) => !o && close()} finalFocus={`#${REVIEW_RESULT_ID}`} title="Allow this on Checkout?" description="Keep this difference on this screen. Your design rules stay the same.">
      {open && (
        <Field className="flex flex-col gap-1.5">
          <FieldLabel className={fieldLabel}>Note for your team</FieldLabel>
          <Textarea ref={note} rows={2} className={textareaClass} />
          <FieldDescription className="text-caption text-muted">Optional. Shown with this flag for this session.</FieldDescription>
        </Field>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>Cancel</Button>
        <Button variant="primary" onClick={() => {
          if (issueId) actions.allow(issueId, note.current?.value ?? "")
          close()
        }}>Allow on Checkout</Button>
      </div>
    </Modal>
  )
}

export function WrongModal() {
  const { state, dispatch } = useStore()
  const open = state.modal === "wrong"
  return (
    <Modal open={open} onOpenChange={(o) => !o && dispatch({ type: "modal", modal: null })} finalFocus={`#${REVIEW_RESULT_ID}`} title="What did Plumb get wrong?" description="Dismiss this finding without changing your rules.">
      {open && <WrongReason />}
    </Modal>
  )
}

function WrongReason() {
  const { state, dispatch } = useStore()
  const actions = useIssueActions()
  const [reason, setReason] = React.useState<string | null>(null)
  const issueId = state.selectedIssueId
  const typeRule = state.rules.find((r) => r.id === "type-scale")
  const close = () => dispatch({ type: "modal", modal: null })

  return (
    <>
      {issueId === "heading" && typeRule && (
        <p className="mb-4 rounded-lg bg-paper p-3 leading-relaxed shadow-hairline">The check used v{CHECKOUT_EVIDENCE.headingVersion}. Your current type scale in v{typeRule.version} includes Display {CHECKOUT_EVIDENCE.heading.observed}.</p>
      )}
      <Field className="flex flex-col gap-2">
        <FieldLabel className={fieldLabel}>Reason (optional)</FieldLabel>
        <RadioGroup value={reason} onValueChange={(value) => setReason(typeof value === "string" ? value : null)} className="flex flex-col gap-1">
          {WRONG_REASONS.map((label) => (
            <label key={label} className="-mx-2 flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 hover:bg-paper">
              <Radio value={label} className="grid size-4 shrink-0 place-items-center rounded-full border border-edge bg-surface data-checked:border-ink data-checked:bg-ink">
                <RadioIndicator className="size-1.5 rounded-full bg-paper" />
              </Radio>
              {label}
            </label>
          ))}
        </RadioGroup>
      </Field>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>Cancel</Button>
        <Button variant="primary" onClick={() => {
          if (!issueId) return
          actions.wrong(issueId, reason ?? undefined)
          close()
        }}>Dismiss flag</Button>
      </div>
    </>
  )
}
