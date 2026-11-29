import * as React from "react"
import {
  STARTING_VERSION,
  getRuleProposal,
  initialIssues,
  initialRules,
  initialTools,
  initialVersions,
  ruleDiff,
  ruleScopeLabel,
  type Issue,
  type IssueStatus,
  type Rule,
  type RuleScope,
  type Tool,
  type ToolId,
  type Version,
} from "@/data"

export type View = "inbox" | "review" | "rules" | "history" | "tools"
export const VIEWS: View[] = ["inbox", "review", "rules", "history", "tools"]

export type FlowStep = "define" | "impact" | "publish"
export interface RuleFlow {
  issueId: string
  step: FlowStep
  name: string
  why: string
  scope: RuleScope
  publishedVersion?: number
  open: boolean
}

interface State {
  view: View
  screenId: string
  selectedIssueId: string | null
  issues: Issue[]
  rules: Rule[]
  versions: Version[]
  tools: Tool[]
  flow: RuleFlow | null
  modal: "allow" | "wrong" | null
  systemVersion: number
  historyVersion: number | null
  guide: { visible: boolean; intro: boolean; introduced: boolean }
}

type Action =
  | { type: "go"; view: View; historyVersion?: number }
  | { type: "openScreen"; screenId: string; issueId?: string | null }
  | { type: "select"; issueId: string | null }
  | { type: "setStatus"; issueId: string; status: Exclude<IssueStatus, "promoted">; note?: string }
  | { type: "startFlow"; issueId: string }
  | { type: "updateFlow"; patch: Partial<Pick<RuleFlow, "name" | "why" | "scope">> & { step?: "define" | "impact" } }
  | { type: "closeFlow" }
  | { type: "publish" }
  | { type: "revert"; toVersion: number }
  | { type: "setTool"; id: ToolId; connected: boolean }
  | { type: "inject" }
  | { type: "modal"; modal: "allow" | "wrong" | null }
  | { type: "guide"; patch: Partial<State["guide"]> }
  | { type: "reset" }

const initialState: State = {
  view: "inbox",
  screenId: "checkout",
  selectedIssueId: "pill",
  issues: initialIssues,
  rules: initialRules,
  versions: initialVersions,
  tools: initialTools,
  flow: null,
  modal: null,
  systemVersion: STARTING_VERSION,
  historyVersion: null,
  guide: { visible: false, intro: false, introduced: false },
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "go":
      return {
        ...state,
        view: action.view,
        historyVersion: action.view === "history" ? action.historyVersion ?? null : null,
      }
    case "openScreen":
      return {
        ...state,
        view: "review",
        screenId: action.screenId,
        selectedIssueId:
          action.issueId === undefined
            ? state.issues.find((i) => i.screenId === action.screenId && i.status === "open")?.id ?? state.issues.find((i) => i.screenId === action.screenId)?.id ?? null
            : action.issueId,
      }
    case "select":
      return { ...state, selectedIssueId: action.issueId }
    case "setStatus":
      return {
        ...state,
        issues: state.issues.map((i) => i.id === action.issueId && i.status !== "promoted"
          ? { ...i, status: action.status, note: action.note?.trim() || undefined }
          : i),
      }
    case "startFlow": {
      const issue = state.issues.find((i) => i.id === action.issueId)
      if (issue?.status !== "open") return state
      const proposal = getRuleProposal(issue, state.rules)
      if (!proposal) return state
      return {
        ...state,
        flow:
          state.flow?.issueId === action.issueId
            ? { ...state.flow, step: "define", open: true }
            : { issueId: issue.id, step: "define", name: proposal.name, why: "", scope: "checkout", open: true },
      }
    }
    case "updateFlow":
      return state.flow?.open && state.flow.step !== "publish" ? { ...state, flow: { ...state.flow, ...action.patch } } : state
    case "closeFlow":
      return { ...state, flow: !state.flow || state.flow.step === "publish" ? null : { ...state.flow, step: "define", open: false } }
    case "publish": {
      const f = state.flow
      if (f?.step !== "impact" || !f.open || !f.why.trim()) return state
      const issue = state.issues.find((i) => i.id === f.issueId)
      if (issue?.status !== "open") return state
      const proposal = getRuleProposal(issue, state.rules, f.scope)
      if (!proposal) return state
      const v = state.systemVersion + 1
      const rule: Rule = {
        id: `rule-v${v}`,
        name: f.name.trim() || proposal.name,
        category: proposal.category,
        value: proposal.value,
        why: f.why.trim(),
        scope: ruleScopeLabel(f.scope),
        version: v,
        author: "Amber",
        isNew: true,
        sourceIssueId: issue.id,
      }
      const version: Version = {
        version: v,
        summary: `Added rule: ${rule.name}`,
        author: "Amber",
        when: "Just now",
        diff: ruleDiff(proposal, f.scope, rule.why),
      }
      return {
        ...state,
        systemVersion: v,
        rules: [rule, ...state.rules.map((r) => ({ ...r, isNew: false }))],
        versions: [version, ...state.versions],
        issues: state.issues.map((i) => (i.id === f.issueId ? { ...i, status: "promoted" } : i)),
        flow: { ...f, name: rule.name, why: rule.why, step: "publish", publishedVersion: v },
      }
    }
    case "revert": {
      if (state.systemVersion <= STARTING_VERSION || action.toVersion !== state.versions[1]?.version) return state
      const removedSources = new Set(state.rules.filter((r) => r.version > action.toVersion).map((r) => r.sourceIssueId))
      return {
        ...state,
        systemVersion: action.toVersion,
        historyVersion: null,
        versions: state.versions.filter((v) => v.version <= action.toVersion),
        rules: state.rules.filter((r) => r.version <= action.toVersion),
        issues: state.issues.map((i) => i.status === "promoted" && removedSources.has(i.id) ? { ...i, status: "open" } : i),
        flow: null,
      }
    }
    case "setTool":
      return { ...state, tools: state.tools.map((t) => (t.id === action.id ? { ...t, connected: action.connected, lastSync: "Just now" } : t)) }
    case "inject": {
      if (state.issues.some((i) => i.id === "settings-spacing")) return state
      return {
        ...state,
        issues: [
          ...state.issues,
          {
            id: "settings-spacing",
            screenId: "settings",
            title: "Spacing off the 4px grid",
            ruleId: "shape-radius",
            ruleText: "Spacing uses the 4px grid",
            found: "Form rows are 18px apart",
            why: "18px isn't on the 4px grid. The nearest steps are 16px and 20px.",
            confidence: "medium",
            pin: { x: 40, y: 60 },
            status: "open",
            expected: "color",
          },
        ],
      }
    }
    case "modal":
      return { ...state, modal: action.modal }
    case "guide":
      return { ...state, guide: { ...state.guide, ...action.patch } }
    case "reset":
      return { ...initialState, guide: { ...state.guide, intro: false } }
  }
}

const Ctx = React.createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null)

export function StoreProvider({ children, initialView }: { children: React.ReactNode; initialView?: View }) {
  const [state, dispatch] = React.useReducer(reducer, initialState, (s) => {
    const hash = (typeof window !== "undefined" ? window.location.hash.replace(/^#\/?/, "") : "") as View
    return { ...s, view: initialView ?? (VIEWS.includes(hash) ? hash : s.view) }
  })

  React.useEffect(() => {
    const next = `#${state.view}`
    if (window.location.hash !== next) window.history.replaceState(null, "", next)
  }, [state.view])

  React.useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, "") as View
      if (VIEWS.includes(hash)) dispatch({ type: "go", view: hash })
    }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error("useStore must be used inside StoreProvider")
  return ctx
}
