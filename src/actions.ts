import { useStore } from "@/store"

export const REVIEW_RESULT_ID = "checkout-decision-result"

export function useIssueActions() {
  const { dispatch } = useStore()

  return {
    fix: (issueId: string) => dispatch({ type: "setStatus", issueId, status: "fixed" }),
    allow: (issueId: string, note: string) => dispatch({ type: "setStatus", issueId, status: "allowed", note }),
    wrong: (issueId: string, reason?: string) => dispatch({ type: "setStatus", issueId, status: "wrong", note: reason }),
    undo: (issueId: string) => dispatch({ type: "setStatus", issueId, status: "open" }),
  }
}
