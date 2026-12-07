import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, expect, test, vi } from "vitest"
import App from "@/App"

const button = (name: string | RegExp) => screen.getByRole("button", { name })
const flag = (n: number) => fireEvent.click(button(new RegExp(`^Flag ${n}:`)))
const dialog = () => within(screen.getByRole("dialog"))
const main = () => within(screen.getByRole("main"))
const options = () => within(screen.getByRole("listbox", { name: "Flags on this screen" })).getAllByRole("option")
const nav = (name: string) => fireEvent.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("button", { name: new RegExp(`^${name}`) }))

function allow(n: number, note = "") {
  flag(n)
  fireEvent.click(button("Allow here"))
  fireEvent.input(dialog().getByRole("textbox", { name: "Note for your team" }), { target: { value: note } })
  fireEvent.click(dialog().getByRole("button", { name: "Allow on Checkout" }))
}

function approve(n: number, version: number, why = "Keep the payment action easy to identify.") {
  flag(n)
  fireEvent.click(button("Make it a rule"))
  fireEvent.input(dialog().getByRole("textbox", { name: "Why this is the right call" }), { target: { value: why } })
  fireEvent.click(dialog().getByRole("button", { name: "Review impact" }))
  fireEvent.click(dialog().getByRole("button", { name: `Approve and publish v${version}` }))
}

afterEach(() => vi.unstubAllGlobals())

test("Checkout is reachable without dismissing a tour", () => {
  window.history.replaceState(null, "", "#inbox")
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(<App />)
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(screen.queryByRole("button", { name: "Review Account settings" })).toBeNull()
  fireEvent.click(button("Review Checkout"))
  expect(main().getByRole("heading", { name: "Review Checkout" })).toBeTruthy()
})

test("the Checkout preview identifies the Acme Commerce storefront", () => {
  render(<App initialView="review" />)
  expect(main().getByText("Acme", { exact: true })).toBeTruthy()
  expect(main().getByText("COMMERCE", { exact: true })).toBeTruthy()
})

test.each(["expanded", "collapsed"] as const)("the %s sidebar uses the same Acme mark as Checkout", (layout) => {
  render(<App initialView="review" />)
  if (layout === "expanded") fireEvent.click(button("Show sidebar"))

  const sidebar = within(screen.getByRole("navigation", { name: "Main" }).closest("aside")!)
  const tile = layout === "expanded"
    ? sidebar.getByText("Acme Commerce", { exact: true }).previousElementSibling
    : sidebar.getByRole("img", { name: /Acme Commerce$/ })
  const storefrontMark = main().getByText("COMMERCE", { exact: true }).closest("div")?.querySelector("svg path")
  const workspaceMark = tile?.querySelector("svg path")

  expect(storefrontMark?.getAttribute("fill")).toBe("#404dd1")
  expect(workspaceMark?.getAttribute("d")).toBe(storefrontMark?.getAttribute("d"))
  expect(workspaceMark?.getAttribute("fill")).toBe(storefrontMark?.getAttribute("fill"))
  if (layout === "collapsed") expect(tile?.getAttribute("aria-label")).toBe("Acme Commerce")
})

test("the optional walkthrough opens and can be hidden without doing any task", () => {
  window.history.replaceState(null, "", "#inbox")
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(<App />)
  fireEvent.click(button(/^Walkthrough/))
  fireEvent.click(dialog().getByRole("button", { name: "Start the walkthrough" }))
  expect(screen.getByRole("region", { name: "Walkthrough" }).textContent).toContain("Open the Checkout review")
  fireEvent.click(button("Hide walkthrough"))
  expect(screen.queryByRole("region", { name: "Walkthrough" })).toBeNull()
  expect(button("Review Checkout")).toBeTruthy()
})

function startWalkthrough() {
  window.history.replaceState(null, "", "#inbox")
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(<App />)
  fireEvent.click(button("Walkthrough"))
  fireEvent.click(dialog().getByRole("button", { name: "Start the walkthrough" }))
  return screen.getByRole("region", { name: "Walkthrough" })
}

test("the review guide explains all three decisions without prescribing a flag or outcome", () => {
  const guide = startWalkthrough()
  fireEvent.click(button("Review Checkout"))
  expect.soft(guide.textContent).toContain("Select a flag to compare it with its rule.")
  expect.soft(guide.textContent).not.toMatch(/step \d+ of|select flag [\d ]+|choose fix/i)
  const disclosure = within(guide).getByRole("button", { name: "Review guide" })
  fireEvent.click(disclosure)
  const help = screen.getByText("Choose what changes", { exact: true }).parentElement!
  for (const choice of ["Fix to match", "Allow here", "Make it a rule"]) expect(within(help).getByText(choice, { exact: true })).toBeTruthy()
  expect(screen.queryByText("Make the pill button a rule", { exact: true })).toBeNull()
})

test.each(["fix", "allow", "publish", "dismiss"] as const)("the guide gives the same recovery hint after %s", (decision) => {
  const guide = startWalkthrough()
  fireEvent.click(button("Review Checkout"))
  if (decision === "fix") fireEvent.click(button("Fix to match"))
  if (decision === "allow") allow(1)
  if (decision === "publish") {
    approve(1, 15)
    fireEvent.click(dialog().getByRole("button", { name: "Back to Checkout" }))
  }
  if (decision === "dismiss") {
    fireEvent.click(button("Report a wrong flag"))
    fireEvent.click(dialog().getByRole("button", { name: "Dismiss flag" }))
  }
  expect(guide.textContent).toContain("Check the result before moving on.")
  expect(guide.textContent).not.toMatch(/step \d+ of|publish|select flag [\d ]+/i)
})

test("a hidden walkthrough resumes without re-opening the introduction", () => {
  startWalkthrough()
  fireEvent.click(button("Hide walkthrough"))
  fireEvent.click(button("Walkthrough"))
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(screen.getByRole("region", { name: "Walkthrough" })).toBeTruthy()
})

const readings = [
  { n: 1, label: "Pay button shape", headline: "Pay uses pill corners", decision: "Pay shape", rule: "8px corners", found: "999px · pill", why: "Matching corners make controls feel related." },
  { n: 2, label: "Button color", headline: "Two buttons use an unlisted blue", decision: "Button color", rule: "Brand 600 · #404DD1", found: "#1A6FE3", why: "A shared primary color makes the next step recognizable across screens." },
  { n: 3, label: "Two primary buttons", headline: "Two buttons are primary", decision: "Two primary buttons", rule: "One primary action", found: "Two primary actions", why: "One primary button makes the next step clear." },
  { n: 4, label: "Heading size", headline: "Checkout heading is 44px", decision: "Heading size", rule: "40px in v13", found: "44px on Checkout", why: "The v13 check used a type scale without 44px." },
]

test("the flag list presents four short labels in pin order", () => {
  render(<App initialView="review" />)
  const flags = within(main().getByRole("listbox", { name: "Flags on this screen" }))
  expect(readings.map(({ label }) => flags.queryByRole("option", { name: label }))).toEqual(options())
})

test.each(readings)("the evidence leads the explanation for $label", ({ n, label, headline, rule, found, why }) => {
  render(<App initialView="review" />)
  flag(n)
  expect(main().getByRole("option", { name: label, selected: true })).toBeTruthy()
  const detail = within(main().getByRole("region", { name: /, details$/ }))
  expect(main().getAllByText(headline, { exact: true })).toEqual([detail.getByRole("heading", { name: headline })])
  const expected = detail.getByText(rule, { exact: true })
  const original = detail.getByText(found, { exact: true })
  const reason = detail.getByText(why, { exact: true })
  for (const evidence of [expected, original]) {
    expect(evidence.compareDocumentPosition(reason) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  }
  if (n === 4) expect(detail.getByText("Current scale: v14 includes Display 44.", { exact: true })).toBeTruthy()
})

test.each(readings)("the decision for flag $n keeps its short label on the comparison tab", ({ n, decision, headline }) => {
  render(<App initialView="review" />)
  flag(n)
  fireEvent.click(screen.getByRole("tab", { name: "What Plumb compared" }))
  const bar = within(main().getByRole("region", { name: new RegExp(`^Decision for flag ${n}:`) }))
  expect(bar.queryByText(decision, { exact: true })).not.toBeNull()
  expect(bar.getByText(`Flag ${String(n).padStart(2, "0")}`, { exact: true })).toBeTruthy()
  expect(bar.queryByText(headline, { exact: true })).toBeNull()
})

test("a shape fix changes Pay alone and stays selected until Next", () => {
  render(<App initialView="review" />)
  // Use the actual rendered Checkout elements, not the explanatory samples.
  const control = (n: number) => button(new RegExp(`^Flag ${n}:`)).previousElementSibling as HTMLElement
  const coupon = control(3).style.borderRadius
  expect(control(2).textContent).toBe("Pay $48.00")
  expect(control(2).style.borderRadius).toBe("999px")
  fireEvent.click(button("Fix to match"))
  expect.soft(control(2).style.borderRadius).toBe("8px")
  expect.soft(control(3).style.borderRadius).toBe(coupon)
  expect.soft(options()[0].getAttribute("aria-selected")).toBe("true")
  expect.soft(main().queryByText(/re-checking against/i)).toBeNull()
  fireEvent.click(button("Next open flag"))
  expect(options()[1].getAttribute("aria-selected")).toBe("true")
})

test("the three decision buttons describe different consequences without a default approval", () => {
  render(<App initialView="review" />)
  for (const [label, words] of [["Fix to match", /update the preview/i], ["Allow here", /keep on this screen only/i], ["Make it a rule", /draft a reusable rule/i]] as const) {
    const action = button(label)
    const desc = action.getAttribute("aria-describedby")
    expect.soft(desc && document.getElementById(desc)?.textContent).toMatch(words)
  }
})

test("allowing every flag records exceptions, not a system match", () => {
  render(<App initialView="review" />)
  for (const i of [1, 2, 3, 4]) allow(i, i === 2 ? "The campaign uses this blue for now." : "")
  expect.soft(main().queryByText("Checkout matches your system")).toBeNull()
  expect.soft(main().getByText("Reviewed with exceptions")).toBeTruthy()
  flag(2)
  expect(main().getByText("The campaign uses this blue for now.")).toBeTruthy()
  nav("Inbox")
  expect(main().getByText("Reviewed with exceptions")).toBeTruthy()
})

test("reopening a local exception clears its note and leaves the rule system alone", () => {
  render(<App initialView="review" />)
  allow(2, "Use this blue for the campaign only.")
  flag(2)
  expect.soft(main().queryByText("Use this blue for the campaign only.")).toBeTruthy()
  fireEvent.click(button("Undo"))
  expect(main().queryByText("Use this blue for the campaign only.")).toBeNull()
  expect(options()[1].textContent).not.toContain("Allowed here")
  nav("History")
  expect(main().getByRole("region", { name: "Changes in v14" })).toBeTruthy()
})

test("approval immediately records the actual rule without showing a send or delivery status", () => {
  render(<App initialView="review" />)
  approve(2, 15, "Focus.")
  expect(dialog().getByRole("button", { name: "View in history" })).toBeTruthy()
  expect(dialog().getByRole("region", { name: "Publishing details" }).textContent).toContain("No tools or teammates were notified.")
  expect(dialog().queryByRole("progressbar")).toBeNull()
  fireEvent.click(dialog().getByRole("button", { name: "View in history" }))
  expect(main().getByRole("region", { name: "Changes in v15" }).textContent).toContain("Focus.")
})

test("reverting v16 preserves the rule and resolved flag from v15", async () => {
  render(<App initialView="review" />)
  approve(1, 15)
  fireEvent.click(await dialog().findByRole("button", { name: "Back to Checkout" }, { timeout: 6000 }))
  approve(2, 16)
  fireEvent.click(await dialog().findByRole("button", { name: "View in history" }, { timeout: 6000 }))
  fireEvent.click(button("Revert to v15"))
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Revert system" }))
  expect(main().getByRole("region", { name: "Changes in v15" }).textContent).toContain("Pay buttons may use a pill shape")
  nav("Inbox")
  fireEvent.click(button("Review Checkout"))
  expect.soft(options()[0].textContent).toContain("Now a rule")
  expect(options()[1].textContent).not.toContain("Now a rule")
}, 14000)

test("a simulated connection does not count Onboarding as checked", async () => {
  render(<App initialView="tools" />)
  fireEvent.click(button("Reconnect Replit"))
  await screen.findByText("Replit reconnected", {}, { timeout: 2400 })
  nav("Inbox")
  expect.soft(main().queryByRole("button", { name: "Onboarding, matches system" })).toBeNull()
  expect(main().getByText("Not checked", { exact: true })).toBeTruthy()
})

test("the decision stays attached to the selected flag even with the context tab open", () => {
  render(<App initialView="review" />)
  flag(4)
  fireEvent.click(screen.getByRole("tab", { name: "What Plumb compared" }))
  const region = main().getByRole("region", { name: /Decision for flag 4: Heading size is off the type scale/ })
  expect(within(region).getByRole("button", { name: "Report a wrong flag" })).toBeTruthy()
})

test("a wrong finding can be dismissed without filling in a reason", () => {
  render(<App initialView="review" />)
  flag(4)
  fireEvent.click(button("Report a wrong flag"))
  expect(dialog().getByText(/v14 includes Display 44/)).toBeTruthy()
  fireEvent.click(dialog().getByRole("button", { name: "Dismiss flag" }))
  expect(options()[3].textContent).toContain("Dismissed")
})

test("an optional correction reason can be read again after closing the dialog", () => {
  render(<App initialView="review" />)
  flag(4)
  fireEvent.click(button("Report a wrong flag"))
  fireEvent.click(dialog().getByRole("radio", { name: "It's already in our system" }))
  fireEvent.click(dialog().getByRole("button", { name: "Dismiss flag" }))
  const inspector = main().getByRole("region", { name: /Heading size is off the type scale, details/ })
  expect(within(inspector).getByText("It's already in our system", { exact: true })).toBeTruthy()
})

test("a previously approved flag leads to its own version, not today's version", () => {
  render(<App initialView="review" />)
  approve(1, 15, "Pay should stand out.")
  fireEvent.click(dialog().getByRole("button", { name: "Back to Checkout" }))
  approve(2, 16, "Use the campaign blue.")
  fireEvent.click(dialog().getByRole("button", { name: "Back to Checkout" }))
  flag(1)
  fireEvent.click(button("View in history"))
  expect(main().getByRole("region", { name: "Changes in v15" }).textContent).toContain("Pay should stand out.")
})

test("a fix can be undone in the decision without an overlay on the canvas", () => {
  render(<App initialView="review" />)
  fireEvent.click(button("Fix to match"))
  const decision = within(main().getByRole("region", { name: /^Decision for flag 1:/ }))
  const undo = decision.getByRole("button", { name: "Undo" })
  expect(screen.queryByText("Preview updated")).toBeNull()
  fireEvent.click(undo)
  expect(decision.getByRole("button", { name: "Fix to match" })).toBeTruthy()
})

function openCommandPalette() {
  const search = button("Search or run a command")
  search.focus()
  fireEvent.click(search)
  const palette = within(screen.getByRole("dialog", { name: "Command palette" }))
  palette.getByRole("combobox", { name: "Search commands" }).focus()
  return palette
}

test("fixing from the command palette leaves focus on the result before Undo", async () => {
  render(<App initialView="review" />)
  const palette = openCommandPalette()
  fireEvent.click(palette.getByText("Fix to match", { exact: true }))
  const decision = main().getByRole("region", { name: /^Decision for flag 1:/ })
  const result = within(decision).getByText("Only the preview changed.").parentElement
  expect(within(decision).getByRole("button", { name: "Undo" })).toBeTruthy()
  await waitFor(() => expect(document.activeElement?.isSameNode(result)).toBe(true))
})

test("closing the reopened palette returns to Search without changing the previous result", async () => {
  render(<App initialView="review" />)
  fireEvent.click(openCommandPalette().getByText("Fix to match", { exact: true }))
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Command palette" })).toBeNull())
  const palette = openCommandPalette()
  fireEvent.keyDown(palette.getByRole("combobox", { name: "Search commands" }), { key: "Escape" })
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Command palette" })).toBeNull())
  expect(document.activeElement?.isSameNode(button("Search or run a command"))).toBe(true)
  expect(button("Undo")).toBeTruthy()
})

test("sample versions are viewable without offering an unsupported rollback", () => {
  render(<App initialView="history" />)
  expect(main().getByRole("region", { name: "Changes in v14" })).toBeTruthy()
  expect(main().queryByRole("button", { name: "Revert to v13" })).toBeNull()
  fireEvent.click(button(/^v13/))
  expect(main().getByRole("region", { name: "Changes in v13" })).toBeTruthy()
})
