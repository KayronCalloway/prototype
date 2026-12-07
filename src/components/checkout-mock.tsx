import { cn } from "@/lib/utils"
import { CHECKOUT_EVIDENCE, type Issue } from "@/data"

function CanvasPin({ issue, number, active, className, onSelect }: { issue: Issue; number: number; active: boolean; className: string; onSelect: () => void }) {
  const open = issue.status === "open"
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Flag ${number}: ${issue.title}`}
      aria-pressed={active}
      className={cn(
        "absolute z-10 flex size-6 cursor-pointer items-center justify-center rounded-full font-mono text-micro font-semibold tabular-nums ring-2 ring-surface motion-safe:transition-transform",
        open ? "bg-drift text-ink" : "bg-paper-2 text-muted",
        active && "scale-110 outline-2 outline-offset-2 outline-ink",
        className
      )}
    >
      {number}
    </button>
  )
}

// Acme Commerce's own mark: a flat "A" whose crossbar reads as a counter or shelf.
// This is the customer's brand, kept in Acme's own palette (brand #404dd1, ink, muted),
// not Plumb's tokens. The flagged off-brand #1a6fe3 is never used.
function AcmeMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M15 5 L24 24 H21.5 L15 10 L8.5 24 H6 Z" fill="#404dd1" />
      <rect x="12.6" y="18.5" width="4.8" height="5.5" rx="1" fill="#404dd1" />
    </svg>
  )
}

// The storefront header on the customer's checkout screen: mark + wordmark.
function AcmeBrand() {
  return (
    <div className="flex w-fit items-center gap-2" aria-hidden="true">
      <AcmeMark />
      <span className="leading-none">
        <span className="block text-[15px] font-semibold tracking-tight text-[#12141A]">Acme</span>
        <span className="mt-0.5 block text-[8.5px] font-medium tracking-[0.16em] text-[#5C5E66]">COMMERCE</span>
      </span>
    </div>
  )
}

// The screen Lovable generated. Each pin is anchored to the element it flags, and
// resolving a flag changes what the screen shows, so a fix is visible right away.
export function CheckoutMock({ issues, selectedId, onPin }: { issues: Issue[]; selectedId: string | null; onPin: (id: string) => void }) {
  const flags = issues.filter((i) => i.screenId === "checkout")
  const status = (id: string) => flags.find((i) => i.id === id)?.status
  const pillFixed = status("pill") === "fixed"
  const blueFixed = status("blue") === "fixed"
  const primaryFixed = status("primary") === "fixed"
  const headingFixed = status("heading") === "fixed"
  const blue = blueFixed ? "var(--brand)" : "var(--off-brand)"

  const pin = (id: string, className: string) => {
    const idx = flags.findIndex((f) => f.id === id)
    const issue = flags[idx]
    return issue && <CanvasPin issue={issue} number={idx + 1} active={selectedId === id} className={className} onSelect={() => onPin(id)} />
  }

  return (
    <div className="rounded-2xl border border-line bg-white px-10 pt-9 pb-10 shadow-[0_1px_2px_rgb(18_20_26/0.05),0_16px_40px_-16px_rgb(18_20_26/0.22)]">
      <AcmeBrand />

      <div className="relative mt-10 inline-block">
        <h2 className="leading-none font-semibold tracking-tight text-[#12141A]" style={{ fontSize: headingFixed ? CHECKOUT_EVIDENCE.heading.standard : CHECKOUT_EVIDENCE.heading.observed }}>Checkout</h2>
        {pin("heading", "top-0 -right-8")}
      </div>

      <div className="mt-6 space-y-1.5">
        <div className="text-[12px] font-medium text-[#5C5E66]">Email</div>
        <div className="h-10 rounded-[8px] bg-[#EEEEF0] px-3 text-[13px] leading-10 text-[#5C5E66]">you@example.com</div>
      </div>
      <div className="mt-4 space-y-1.5">
        <div className="text-[12px] font-medium text-[#5C5E66]">Card number</div>
        <div className="h-10 rounded-[8px] bg-[#EEEEF0] px-3 font-mono text-[13px] leading-10 text-[#5C5E66]">4242 4242 4242 4242</div>
      </div>

      <div className="relative mt-5 inline-block">
        <span
          className={cn("inline-flex h-9 items-center px-5 text-[13px] font-semibold", primaryFixed ? "border border-[#D1CCBF] text-[#12141A]" : "text-white")}
          style={{ background: primaryFixed ? "transparent" : blue, borderRadius: CHECKOUT_EVIDENCE.radius.standard }}
        >
          Apply coupon
        </span>
        {pin("primary", "-top-2.5 -right-2.5")}
      </div>

      <div className="mt-6 space-y-2 text-[14px] text-[#5C5E66]">
        <div className="flex justify-between"><span>Subtotal</span><span>$44.00</span></div>
        <div className="flex justify-between"><span>Shipping</span><span>$4.00</span></div>
        <div className="my-3 h-px bg-[#E5E2DA]" />
        <div className="flex justify-between text-[15px] font-semibold text-[#12141A]"><span>Total</span><span>$48.00</span></div>
      </div>

      <div className="relative mt-7">
        <div className="flex h-12 items-center justify-center text-[15px] font-semibold text-white" style={{ background: blue, borderRadius: pillFixed ? CHECKOUT_EVIDENCE.radius.standard : CHECKOUT_EVIDENCE.radius.observed }}>
          Pay $48.00
        </div>
        {pin("blue", "-top-2.5 -left-2.5")}
        {pin("pill", "-top-2.5 -right-2.5")}
      </div>
    </div>
  )
}
