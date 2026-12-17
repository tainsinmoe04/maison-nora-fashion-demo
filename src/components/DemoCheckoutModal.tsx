"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Sparkles, X } from "lucide-react";
import type { Language, Product, ProductVariant } from "@/types/product";
import { brandConfig } from "@/lib/brand.config";
import { formatMMK } from "@/lib/format";

export type DemoCartItem = {
  product: Product;
  quantity: number;
  variant?: ProductVariant;
};

function effectiveUnitPrice(product: Product, variant?: ProductVariant): number {
  const base =
    product.sale_price != null && product.sale_price < product.price
      ? product.sale_price
      : product.price;
  return Math.max(0, base + (variant?.priceDelta ?? 0));
}

export function DemoCheckoutModal({
  items,
  subtotal,
  language,
  onClose,
  onOrderComplete,
}: {
  items: DemoCartItem[];
  subtotal: number;
  language: Language;
  onClose: () => void;
  onOrderComplete: () => void;
}) {
  const mm = language === "mm";
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Yangon");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const buildOrderMessage = () => {
    const lines = items.map(({ product, quantity, variant }) => {
      const unit = effectiveUnitPrice(product, variant);
      const label = variant ? `${product.name} (${variant.label})` : product.name;
      return `• ${label} × ${quantity} — ${formatMMK(unit * quantity)}`;
    });
    return [
      `[${brandConfig.storeName} — Demo Order Inquiry]`,
      ...lines,
      `Total: ${formatMMK(subtotal)}`,
      customerName.trim() ? `Name: ${customerName.trim()}` : null,
      phone.trim() ? `Phone: ${phone.trim()}` : null,
      city.trim() ? `City: ${city.trim()}` : null,
      note.trim() ? `Note: ${note.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleCopyForMessenger = async () => {
    const message = buildOrderMessage();
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  const handleSimulateOrder = (event: React.FormEvent) => {
    event.preventDefault();
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    setSubmittedRef(`${brandConfig.orderPrefix}-DEMO-${randomCode}`);
    onOrderComplete();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`relative max-h-[calc(100dvh-24px)] w-full max-w-[640px] overflow-y-auto rounded-2xl border border-[#E6E2DC] bg-white text-[#1A1918] shadow-2xl${mm ? " mm-ui" : ""}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5E5] bg-white px-6 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
              {brandConfig.storeName} · {mm ? "နမူနာ အော်ဒါစနစ်" : "Demo Mode"}
            </p>
            <h2 className="mt-0.5 text-lg font-medium tracking-[-0.02em]">
              {submittedRef
                ? mm
                  ? "နမူနာ အော်ဒါ တင်ပြီးပါပြီ"
                  : "Demo Order Confirmed"
                : mm
                  ? "အော်ဒါအတည်ပြုရန် (Demo)"
                  : "Demo Checkout"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={mm ? "ပိတ်ရန်" : "Close checkout"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E2DC] text-[#1A1918] transition-colors hover:bg-[#FAF8F5]"
          >
            <X size={17} strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-3 rounded-xl border border-brand/15 bg-brand-soft px-4 py-3 text-xs leading-relaxed text-brand">
            <Sparkles size={16} className="mt-0.5 shrink-0" />
            <p>
              {mm
                ? "ဤစတိုးသည် Frontend-only နမူနာ (Demo Mode) ဖြစ်ပါသည်။ ငွေပေးချေမှု အစစ်နှင့် ဒေတာဘေ့စ်သိမ်းဆည်းမှု မပါဝင်ပါ။"
                : "Interactive frontend-only preview. No real payment is charged and no personal data is stored — use this flow to experience the customer checkout journey."}
            </p>
          </div>

          {submittedRef ? (
            <div className="mt-6 space-y-5 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
                <Check size={22} strokeWidth={1.8} />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">
                  {mm ? "နမူနာ အော်ဒါနံပါတ်" : "Simulated Order Reference"}
                </p>
                <p className="mt-1 font-mono text-xl font-semibold tracking-wider text-[#111111]">
                  {submittedRef}
                </p>
                <p className="mx-auto mt-3 max-w-[42ch] text-sm leading-relaxed text-[#737373]">
                  {mm
                    ? "သင့်နမူနာအော်ဒါကို အောင်မြင်စွာ စမ်းသပ်တင်ပြီးပါပြီ။ တကယ့်စတိုးတွင် ဤအဆင့်မှ KBZPay / WavePay / COD နှင့် Messenger / Telegram သို့ အလိုအလျောက် ပို့ဆောင်ပေးနိုင်ပါသည်။"
                    : "Your simulated order has been placed and the demo cart has been cleared. In a live deployment, this step connects directly to Messenger, Telegram alerts, or local payment verification."}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-11 items-center justify-center bg-brand px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
                >
                  {mm ? "ဆိုင်သို့ ပြန်သွားရန်" : "Continue Browsing"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSimulateOrder} className="mt-6 space-y-6">
              <div className="rounded-xl border border-[#E5E5E5] bg-[#FAF8F5] p-4">
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  {mm ? "အော်ဒါ အကျဉ်းချုပ်" : "Order Summary"}
                </p>
                <ul className="mt-3 divide-y divide-[#E5E5E5] text-sm">
                  {items.map(({ product, quantity, variant }) => {
                    const unit = effectiveUnitPrice(product, variant);
                    return (
                      <li
                        key={`${product.id}::${variant?.id ?? ""}`}
                        className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#111111]">{product.name}</p>
                          <p className="text-xs text-[#737373]">
                            {[variant?.label, `Qty ${quantity}`].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <span className="shrink-0 font-medium text-[#111111]">
                          {formatMMK(unit * quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-[#E5E5E5] pt-3 text-base font-semibold text-[#111111]">
                  <span>{mm ? "စုစုပေါင်း" : "Total"}</span>
                  <span>{formatMMK(subtotal)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                    {mm ? "အမည်" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder={mm ? "ဥပမာ - မနိုရာ" : "e.g. Nora Lin"}
                    className="mt-1.5 w-full border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                    {mm ? "ဖုန်းနံပါတ်" : "Phone Number"}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="09 000 000 000"
                    className="mt-1.5 w-full border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                    {mm ? "မြို့ / မြို့နယ်" : "City / Township"}
                  </label>
                  <select
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    className="mt-1.5 w-full border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                  >
                    <option value="Yangon">Yangon</option>
                    <option value="Mandalay">Mandalay</option>
                    <option value="Naypyidaw">Naypyidaw</option>
                    <option value="Taunggyi">Taunggyi</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                    {mm ? "မှတ်ချက် (မထည့်လည်းရ)" : "Delivery Note (Optional)"}
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={mm ? "အချိန် သို့မဟုတ် အရွယ်အစားမှတ်ချက်" : "Preferred delivery time"}
                    className="mt-1.5 w-full border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={handleCopyForMessenger}
                  className="flex flex-1 items-center justify-center gap-2 border border-brand bg-white px-4 py-3.5 text-sm font-medium text-brand transition-colors hover:bg-brand-soft"
                >
                  {copied ? <Check size={16} /> : <MessageCircle size={16} />}
                  <span>
                    {copied
                      ? mm
                        ? "Messenger စာသား ကူးယူပြီးပါပြီ"
                        : "Copied for Messenger!"
                      : mm
                        ? "Messenger ဖြင့်ပို့ရန် ကူးယူမည်"
                        : "Copy Order for Messenger"}
                  </span>
                  {!copied && <Copy size={14} className="opacity-70" />}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-brand px-4 py-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
                >
                  {mm ? "နမူနာ အော်ဒါတင်မည်" : "Place Demo Order"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
