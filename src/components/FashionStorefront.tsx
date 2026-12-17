"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import type { Language, Product, ProductVariant } from "@/types/product";
import { brandConfig } from "@/lib/brand.config";
import { fashionProducts } from "@/data/fashionCatalog";
import { categoryLabel, formatMMK } from "@/lib/format";
import { CART_STORAGE_KEY, LANGUAGE_STORAGE_KEY, readStoredCart } from "@/lib/cartStorage";
import { DemoCheckoutModal, type DemoCartItem } from "@/components/DemoCheckoutModal";

const money = formatMMK;
const VISIBLE_BATCH = 12;
const HAS_MM = /[\u1000-\u109F]/;
const HAS_EN = /[A-Za-z]/;

const cartLineKey = (productId: string, variantId?: string) => `${productId}::${variantId ?? ""}`;

function localizedCopy(text: string, language: Language): string {
  const trimmed = text.trim();
  if (!trimmed || !HAS_MM.test(trimmed) || !HAS_EN.test(trimmed)) return trimmed;
  if (trimmed.includes("·")) {
    const parts = trimmed.split(/\s*·\s*/).filter(Boolean);
    const mmParts = parts.filter((part) => HAS_MM.test(part));
    const enParts = parts.filter((part) => !HAS_MM.test(part));
    if (mmParts.length && enParts.length) {
      return (language === "mm" ? mmParts : enParts).join(" · ");
    }
  }
  const mmStart = trimmed.search(HAS_MM);
  if (mmStart > 0) {
    const before = trimmed.slice(0, mmStart).trim();
    const after = trimmed.slice(mmStart).trim();
    if (/[.!?]$/.test(before) && after) {
      return language === "mm" ? after : before;
    }
  }
  return trimmed;
}

function tagLabel(tag: string, language: Language) {
  const [en, mm] = tag.split("/").map((part) => part.trim());
  const localized = language === "mm" ? mm : en;
  return localized || tag;
}

function getEffectivePricing(product: Product, quantity: number, priceDelta = 0) {
  const basePrice = Math.max(0, product.price + priceDelta);
  const salePrice =
    product.sale_price != null && product.sale_price < product.price
      ? Math.max(0, product.sale_price + priceDelta)
      : null;
  const effectivePrice = salePrice ?? basePrice;
  return {
    basePrice,
    effectivePrice,
    lineTotal: effectivePrice * quantity,
  };
}

export function FashionStorefront() {
  const [language, setLanguage] = useState<Language>("en");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<DemoCartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [category, setCategory] = useState("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(VISIBLE_BATCH);
  const [addedNotice, setAddedNotice] = useState("");

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (savedLang === "en" || savedLang === "mm") setLanguage(savedLang);
      const savedLines = readStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
      setCart(
        savedLines.flatMap((line) => {
          const product = fashionProducts.find((entry) => entry.id === line.productId);
          if (!product || !Number.isInteger(line.quantity) || line.quantity <= 0 || product.stock <= 0) return [];
          const variant = line.variantId
            ? (product.variants ?? []).find((entry) => entry.id === line.variantId)
            : line.variantLabel
              ? (product.variants ?? []).find((entry) => entry.label === line.variantLabel)
              : undefined;
          return [
            {
              product,
              quantity: Math.min(line.quantity, product.stock),
              ...(variant ? { variant } : {}),
            },
          ];
        }),
      );
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }
    setCartHydrated(true);
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(
          cart.map(({ product, quantity, variant }) => ({
            productId: product.id,
            quantity,
            ...(variant ? { variantId: variant.id, variantLabel: variant.label } : {}),
          })),
        ),
      );
    } catch {
      // Ignore storage write errors.
    }
  }, [cart, cartHydrated]);

  const toggleLanguage = () => {
    const next: Language = language === "en" ? "mm" : "en";
    setLanguage(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors.
    }
  };

  useEffect(() => {
    if (!addedNotice) return;
    const timeout = window.setTimeout(() => setAddedNotice(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [addedNotice]);

  const overlayOpen = Boolean(selectedProduct || cartOpen || checkoutOpen);

  useEffect(() => {
    document.body.style.overflow = overlayOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [overlayOpen]);

  useEffect(() => {
    if (!overlayOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSelectedProduct(null);
      setCartOpen(false);
      setCheckoutOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayOpen]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    const filtered = fashionProducts.filter((product) => {
      const taxonomyCategory = brandConfig.categories.find((item) => item.value === product.category);
      const searchable = [
        product.name,
        product.category,
        taxonomyCategory?.en,
        taxonomyCategory?.mm,
        ...product.tags,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (category === "all" || product.category === category) &&
        selectedTags.every((tag) => product.tags.includes(tag))
      );
    });
    if (sort === "price-low") return [...filtered].sort((a, b) => a.price - b.price);
    if (sort === "price-high") return [...filtered].sort((a, b) => b.price - a.price);
    if (sort === "rating") return [...filtered].sort((a, b) => b.rating - a.rating);
    return filtered;
  }, [query, sort, category, selectedTags]);

  useEffect(() => {
    setVisibleCount(VISIBLE_BATCH);
  }, [query, category, selectedTags, sort]);

  const shownProducts = visibleProducts.slice(0, visibleCount);
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) => total + getEffectivePricing(item.product, item.quantity, item.variant?.priceDelta ?? 0).lineTotal,
    0,
  );

  const addToCart = (product: Product, quantity = 1, variant?: ProductVariant) => {
    if (product.stock <= 0) return;
    const key = cartLineKey(product.id, variant?.id);
    setCart((current) => {
      const existing = current.find((item) => cartLineKey(item.product.id, item.variant?.id) === key);
      const nextQuantity = Math.min(product.stock, (existing?.quantity ?? 0) + quantity);
      if (existing) {
        return current.map((item) =>
          cartLineKey(item.product.id, item.variant?.id) === key ? { ...item, quantity: nextQuantity } : item,
        );
      }
      return [
        ...current,
        { product, quantity: Math.min(quantity, product.stock), ...(variant ? { variant } : {}) },
      ];
    });
    setSelectedProduct(null);
    setCartOpen(false);
    setAddedNotice(variant ? `${product.name} (${variant.label})` : product.name);
  };

  const updateQuantity = (id: string, quantity: number, variantId?: string) => {
    const product = fashionProducts.find((item) => item.id === id);
    const key = cartLineKey(id, variantId);
    if (quantity < 1 || !product) {
      return setCart((current) => current.filter((item) => cartLineKey(item.product.id, item.variant?.id) !== key));
    }
    setCart((current) =>
      current.map((item) =>
        cartLineKey(item.product.id, item.variant?.id) === key
          ? { ...item, quantity: Math.min(product.stock, quantity) }
          : item,
      ),
    );
  };

  const toggleTag = (tag: string) =>
    setSelectedTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  const activeFilters = category !== "all" || selectedTags.length > 0;
  const clearFilters = () => {
    setCategory("all");
    setSelectedTags([]);
  };

  return (
    <div className={`min-h-screen bg-white text-[#111111] ${language === "mm" ? "language-mm" : ""}`}>
      <Navbar
        itemCount={itemCount}
        language={language}
        storeName={brandConfig.storeName}
        onLanguageToggle={toggleLanguage}
        onCart={() => setCartOpen(true)}
        onSearch={() => setSearchOpen((open) => !open)}
      />
      {searchOpen && (
        <div className="fixed inset-x-0 top-[64px] md:top-[76px] z-40 border-b border-[#E5E5E5] bg-white px-5 py-4 md:px-8 xl:px-12">
          <div className="mx-auto flex w-full max-w-[1920px] items-center gap-3">
            <Search size={17} strokeWidth={1.5} />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={language === "en" ? "Search products" : "ထုတ်ကုန်များ ရှာရန်"}
              className="w-full bg-transparent text-base outline-none placeholder:text-[#8A8A8A] sm:text-sm"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label={language === "en" ? "Clear search" : "ရှာဖွေမှု ဖျက်မည်"}
                className="flex min-h-11 min-w-10 shrink-0 items-center justify-center text-[#737373] hover:text-[#111111]"
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            )}
            <button
              onClick={() => setSearchOpen(false)}
              aria-label={language === "en" ? "Close search" : "ရှာဖွေမှု ပိတ်ရန်"}
            >
              <X size={17} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
      <main>
        <Hero
          language={language}
          onDiscover={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}
        />
        <section id="products" className="scroll-mt-20">
          <div
            className={`mx-auto w-full max-w-[1920px] px-5 pb-7 pt-20 md:px-8 md:pb-10 md:pt-28 xl:px-12${language === "mm" ? " mm-ui" : ""}`}
          >
            <h2
              className={`text-[clamp(3rem,7vw,7.5rem)] leading-[0.86] tracking-[-0.07em]${language === "mm" ? " md:!leading-[1.45] md:!tracking-normal" : ""}`}
            >
              {language === "en" ? "all products" : "ထုတ်ကုန်များ"}
            </h2>
          </div>
          <div className={`border-y border-[#E5E5E5]${language === "mm" ? " mm-ui" : ""}`}>
            <div className="mx-auto grid w-full max-w-[1920px] grid-cols-2 md:grid-cols-3">
              <div className="flex items-center border-r border-[#E5E5E5] px-5 py-4 text-sm font-medium md:px-8 xl:px-12">
                {visibleProducts.length} {language === "en" ? "results" : "ရလဒ်များ"}
              </div>
              <div className="flex items-stretch border-r border-[#E5E5E5]">
                <button
                  onClick={() => setFiltersOpen((open) => !open)}
                  className="flex min-h-11 flex-1 items-center justify-between gap-3 px-5 py-4 text-sm font-medium md:px-8 xl:px-12"
                >
                  <span>{language === "en" ? "Filters +" : "စစ်ထုတ်ရန် +"}</span>
                  <span className="truncate text-[#8A8A8A]">
                    {selectedTags.length
                      ? `${selectedTags.length} ${language === "en" ? "tags" : "တက်ဂ်များ"}`
                      : language === "en"
                        ? "category"
                        : "အမျိုးအစား"}
                  </span>
                </button>
                {activeFilters && (
                  <button
                    onClick={clearFilters}
                    className="shrink-0 border-l border-[#E5E5E5] px-4 text-xs font-medium text-[#737373] underline underline-offset-4 hover:text-[#111111]"
                  >
                    {language === "en" ? "Clear" : "ဖျက်မည်"}
                  </button>
                )}
              </div>
              <label className="col-span-2 flex items-center justify-between border-t border-[#E5E5E5] px-5 py-4 text-sm font-medium md:col-span-1 md:border-t-0 md:px-8 xl:px-12">
                <span>{language === "en" ? "Sort by" : "စီရန်"}</span>
                <span className="flex items-center gap-2">
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    className="appearance-none bg-transparent text-right outline-none"
                  >
                    <option value="featured">
                      {language === "en" ? "Featured" : "အထူးရွေးချယ်ထားသော"}
                    </option>
                    <option value="rating">
                      {language === "en" ? "Rating" : "အဆင့်သတ်မှတ်ချက်"}
                    </option>
                    <option value="price-low">
                      {language === "en" ? "Price low" : "စျေးနိမ့်မှ"}
                    </option>
                    <option value="price-high">
                      {language === "en" ? "Price high" : "စျေးမြင့်မှ"}
                    </option>
                  </select>
                  <ChevronDown size={13} strokeWidth={1.5} />
                </span>
              </label>
            </div>
            {filtersOpen && (
              <div
                className={`mx-auto border-t border-[#E5E5E5] px-5 py-5 md:px-8 xl:px-12${language === "mm" ? " mm-ui" : ""}`}
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCategory("all")}
                    className={`min-h-11 border px-3 py-2 text-sm font-medium ${category === "all" ? "border-[#111111] bg-[#111111] text-white" : "border-[#E5E5E5]"}`}
                  >
                    {language === "en" ? "All" : "အားလုံး"}
                  </button>
                  {brandConfig.categories
                    .filter((item) => item.value !== "all")
                    .map((item) => (
                      <button
                        key={item.value}
                        onClick={() => setCategory(category === item.value ? "all" : item.value)}
                        className={`min-h-11 border px-3 py-2 text-sm font-medium ${category === item.value ? "border-[#111111] bg-[#111111] text-white" : "border-[#E5E5E5]"}`}
                      >
                        {item[language]}
                      </button>
                    ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {brandConfig.tags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`min-h-11 rounded-full border px-3 py-2 text-sm font-medium ${selectedTags.includes(tag) ? "border-[#111111] bg-[#111111] text-white" : "border-[#E5E5E5]"}`}
                    >
                      {tagLabel(tag, language)}
                    </button>
                  ))}
                </div>
                {activeFilters && (
                  <div className="mt-5">
                    <button
                      onClick={clearFilters}
                      className="min-h-11 border border-[#111111] px-4 py-2 text-sm font-medium"
                    >
                      {language === "en" ? "Clear filters" : "အားလုံးပြန်ကြည့်ရန်"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="mx-auto grid w-full max-w-[1920px] grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {shownProducts.map((product) => (
              <ProductCell
                key={product.id}
                product={product}
                language={language}
                onClick={() => setSelectedProduct(product)}
              />
            ))}
          </div>
          {visibleProducts.length > visibleCount && (
            <div className="mx-auto flex w-full max-w-[1920px] justify-center px-5 py-14 md:px-8 xl:px-12">
              <button
                onClick={() => setVisibleCount((count) => count + VISIBLE_BATCH)}
                className="min-h-12 border border-[#111111] px-8 py-3 text-sm font-medium transition-colors hover:bg-[#111111] hover:text-white"
              >
                {language === "en"
                  ? `Load More (${shownProducts.length} / ${visibleProducts.length})`
                  : `နောက်ထပ်ကြည့်ရန် (${shownProducts.length} / ${visibleProducts.length})`}
              </button>
            </div>
          )}
          {visibleProducts.length === 0 && (
            <div className="mx-auto flex w-full max-w-[1920px] flex-col items-center justify-center gap-6 px-5 py-24 text-center md:px-8 xl:px-12">
              <p
                className={`text-lg tracking-[-0.03em]${language === "mm" ? " md:leading-[1.45] md:tracking-normal" : ""}`}
              >
                {language === "en" ? "No products found" : "ပစ္စည်းမတွေ့ပါ"}
              </p>
              <button
                onClick={() => {
                  clearFilters();
                  setQuery("");
                }}
                className="min-h-11 border border-[#111111] px-6 py-2 text-sm font-medium transition-colors hover:bg-[#111111] hover:text-white"
              >
                {language === "en" ? "Reset filters" : "အားလုံးပြန်ကြည့်ရန်"}
              </button>
            </div>
          )}
        </section>
      </main>
      {addedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 border border-brand/20 bg-white px-4 py-3 text-sm text-brand shadow-lg"
        >
          <Check size={16} />
          {language === "en"
            ? `${addedNotice} added to cart`
            : `${addedNotice} ဈေးခြင်းထဲ ထည့်ပြီးပါပြီ`}
        </div>
      )}
      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          language={language}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
        />
      )}
      {cartOpen && (
        <CartDrawer
          items={cart}
          subtotal={subtotal}
          language={language}
          onClose={() => setCartOpen(false)}
          onUpdate={updateQuantity}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />
      )}
      {checkoutOpen && (
        <DemoCheckoutModal
          items={cart}
          subtotal={subtotal}
          language={language}
          onClose={() => setCheckoutOpen(false)}
          onOrderComplete={() => setCart([])}
        />
      )}
      <footer id="about" className="border-t border-[#E5E5E5] px-5 py-8 md:px-8 xl:px-12">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className={language === "mm" ? "md:space-y-3" : undefined}>
            <p className="font-serif text-2xl italic">{brandConfig.storeName.toLowerCase()}</p>
            <p
              className={`mt-2 max-w-[52ch] text-[11px] leading-[1.6] text-[#737373]${language === "mm" ? " md:mt-3 md:leading-relaxed md:tracking-normal" : ""}`}
            >
              {language === "mm" ? brandConfig.descriptionMM : brandConfig.descriptionEN}
            </p>
            {(brandConfig.contact.phone || brandConfig.contact.address) && (
              <p
                className={`mt-3 text-[11px] leading-[1.6] text-[#737373]${language === "mm" ? " md:leading-relaxed md:tracking-normal" : ""}`}
              >
                {[brandConfig.contact.phone, brandConfig.contact.address].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <div
            className={`flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.12em] text-[#737373] sm:text-[10px] lg:text-sm${language === "mm" ? " mm-ui md:leading-relaxed md:tracking-normal" : ""}`}
          >
            <a href="#products">{language === "en" ? "Shop" : "စျေးဝယ်ရန်"}</a>
            <a href="#about">{language === "en" ? "About" : "အကြောင်းအရာ"}</a>
            {brandConfig.contact.viber && (
              <a href={brandConfig.contact.viber} target="_blank" rel="noopener noreferrer">
                Viber
              </a>
            )}
            {brandConfig.contact.telegram && (
              <a href={brandConfig.contact.telegram} target="_blank" rel="noopener noreferrer">
                Telegram
              </a>
            )}
            {brandConfig.contact.facebook && (
              <a href={brandConfig.contact.facebook} target="_blank" rel="noopener noreferrer">
                Facebook
              </a>
            )}
            <span>
              ©{" "}
              {(() => {
                const now = new Date().getFullYear();
                return now > brandConfig.footer.startYear
                  ? `${brandConfig.footer.startYear}–${now}`
                  : `${brandConfig.footer.startYear}`;
              })()}{" "}
              {brandConfig.footer.copyrightOwner}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Navbar({
  itemCount,
  language,
  storeName,
  onLanguageToggle,
  onCart,
  onSearch,
}: {
  itemCount: number;
  language: Language;
  storeName: string;
  onLanguageToggle: () => void;
  onCart: () => void;
  onSearch: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5E5] bg-white text-[#111111]">
      <div className="mx-auto flex min-h-[64px] w-full max-w-[1920px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5 md:min-h-[76px] md:px-8 xl:px-12">
        <nav
          className={`hidden shrink-0 items-center gap-6 text-[13px] font-medium lg:flex lg:text-sm xl:gap-8${language === "mm" ? " mm-ui" : ""}`}
        >
          <a href="#products">{language === "en" ? "Shop" : "စျေးဝယ်ရန်"}</a>
          <a href="#about">{language === "en" ? "About" : "အကြောင်းအရာ"}</a>
        </nav>
        <a
          href="#top"
          aria-label={storeName}
          className="shrink-0 text-base font-medium uppercase tracking-[0.14em] sm:text-lg sm:tracking-[0.2em] lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:text-2xl lg:tracking-[0.26em]"
        >
          {storeName}
        </a>
        <div className="flex min-w-0 shrink-0 items-center gap-0.5 sm:gap-2 lg:gap-4">
          <button
            onClick={onLanguageToggle}
            className="min-h-11 shrink-0 whitespace-nowrap px-1 text-[11px] font-medium sm:text-sm"
            aria-label={language === "en" ? "Toggle language" : "ဘာသာစကား ပြောင်းရန်"}
          >
            <span className="sm:hidden">{language === "en" ? "EN" : "MM"}</span>
            <span className="hidden sm:inline">
              {language === "en" ? "EN / မြန်မာ" : "မြန်မာ / EN"}
            </span>
          </button>
          <button
            onClick={onSearch}
            className="flex min-h-11 min-w-9 items-center justify-center sm:min-w-10"
            aria-label={language === "en" ? "Search" : "ထုတ်ကုန်များ ရှာရန်"}
          >
            <Search size={20} className="md:h-[22px] md:w-[22px]" strokeWidth={1.5} />
          </button>
          <button
            onClick={onCart}
            className="relative flex min-h-11 min-w-9 items-center justify-center sm:min-w-10"
            aria-label={
              language === "en" ? `Cart, ${itemCount} items` : `ဈေးခြင်း၊ ${itemCount} ခု`
            }
          >
            <ShoppingBag size={20} className="md:h-[22px] md:w-[22px]" strokeWidth={1.5} />
            {itemCount > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-brand px-1 text-[9px] text-white">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function Hero({ onDiscover, language }: { onDiscover: () => void; language: Language }) {
  const overlayStyle = brandConfig.heroOverlayStyle;
  const isDark = overlayStyle === "dark-fade";
  const textTone = isDark ? "text-[#FAF8F5]" : "text-[#111111]";
  const subTextTone = isDark ? "text-[#F3EFEA]/90" : "text-[#111111]";
  const ctaTone = isDark ? "bg-[#FAF8F5] text-[#111111] hover:bg-white" : "bg-[#111111] text-white";
  const sectionTone = isDark
    ? "h-[85svh] min-h-[520px] bg-[#120E0C] md:h-[94svh] lg:h-[100svh]"
    : "h-[100svh] min-h-[520px] bg-white";
  const enHeroTitle = brandConfig.heroTitleEN;
  const commaBreakIndex = enHeroTitle.indexOf(", ");
  const heroHeading =
    language === "mm"
      ? brandConfig.heroTitleMM
      : commaBreakIndex > 0
        ? (
            <>
              {enHeroTitle.slice(0, commaBreakIndex + 1)}
              <br className="hidden sm:inline" />{" "}
              {enHeroTitle.slice(commaBreakIndex + 2)}
            </>
          )
        : enHeroTitle;
  const showTagline = Boolean(brandConfig.taglineEN) && String(brandConfig.taglineEN) !== String(brandConfig.heroTitleEN);

  return (
    <>
      <section id="top" className={`relative flex ${sectionTone} items-end overflow-hidden ${textTone}`}>
        <Image
          src={brandConfig.heroMobileImageUrl}
          alt={language === "mm" ? brandConfig.heroTitleMM : brandConfig.heroTitleEN}
          fill
          priority
          unoptimized
          sizes="100vw"
          className="block object-cover object-center md:hidden"
        />
        <Image
          src={brandConfig.heroImageUrl}
          alt={language === "mm" ? brandConfig.heroTitleMM : brandConfig.heroTitleEN}
          fill
          priority
          unoptimized
          sizes="100vw"
          className="hidden object-cover object-center md:block"
        />
        {overlayStyle === "light-fade" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(115%_90%_at_0%_100%,rgba(255,255,255,0.96)_0%,rgba(255,255,255,0.78)_26%,rgba(255,255,255,0.38)_50%,rgba(255,255,255,0)_74%)]"
          />
        )}
        {overlayStyle === "dark-fade" && (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_85%_at_0%_100%,rgba(12,9,7,0.82)_0%,rgba(12,9,7,0.48)_32%,rgba(12,9,7,0.12)_60%,rgba(12,9,7,0)_82%)]"
            />
          </>
        )}
        <div className="relative z-10 mx-auto w-full max-w-[1920px] px-5 pb-12 md:px-8 md:pb-16 xl:px-12">
          <div
            className={`max-w-2xl sm:max-w-3xl lg:max-w-4xl xl:max-w-5xl ${textTone}${language === "mm" ? " md:space-y-4" : ""}`}
          >
            <h1
              className={
                language === "mm"
                  ? `font-mm-hero text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.45] tracking-normal ${textTone}`
                  : `text-[clamp(3rem,7vw,7rem)] font-semibold leading-[0.98] tracking-[-0.07em] ${textTone}`
              }
            >
              {heroHeading}
            </h1>
            {showTagline && (
              <p
                className={`mt-4 max-w-[42ch] text-sm leading-relaxed ${subTextTone} md:text-base${language === "mm" ? " md:mt-5 leading-[1.7] tracking-normal font-normal" : ""}`}
              >
                {language === "mm" ? brandConfig.taglineMM : brandConfig.taglineEN}
              </p>
            )}
            <button
              onClick={onDiscover}
              className={`mt-7 inline-flex min-h-12 items-center gap-3 rounded-full ${ctaTone} px-6 py-3 text-sm font-medium shadow-sm transition-transform hover:scale-[1.03] active:scale-[0.98]${language === "mm" ? " md:mt-8 tracking-normal" : ""}`}
            >
              {language === "mm" ? brandConfig.heroButtonMM : brandConfig.heroButtonEN}{" "}
              <ArrowRight size={17} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function ProductCell({
  product,
  language,
  onClick,
}: {
  product: Product;
  language: Language;
  onClick: () => void;
}) {
  const pricing = getEffectivePricing(product, 1);
  const unitValue = product.volume?.trim();
  const subtitle = [unitValue, categoryLabel(product.category, language)].filter(Boolean).join(" · ");

  return (
    <article
      onClick={onClick}
      className="group relative isolate flex min-h-[300px] cursor-pointer flex-col overflow-hidden border-b border-r border-[#E5E5E5] p-3 text-left transition-opacity last:border-r-0 hover:opacity-90 sm:min-h-[350px] sm:p-0 md:min-h-0 md:p-4"
    >
      <div className="relative z-10 flex items-center justify-between px-0 pt-0 text-[10px] uppercase tracking-[0.1em] text-[#737373] sm:px-6 sm:pt-5 md:px-0 md:pt-0">
        <span>
          ★ {product.rating} · {product.review_count}
        </span>
        {product.stock <= 0 ? (
          <span className="absolute right-0 top-0 whitespace-nowrap bg-[#111111] px-2 py-1 text-[10px] font-semibold text-white sm:right-6 sm:top-4 md:right-0 md:top-0">
            {language === "en" ? "OUT OF STOCK" : "လက်ကျန်ကုန်"}
          </span>
        ) : (
          product.is_new && (
            <span className="pr-24 md:pr-0">
              {language === "en" ? "New arrival" : "အသစ်ရောက်ရှိမှု"}
            </span>
          )
        )}
      </div>
      <div className="relative flex flex-1 items-center justify-center px-0 py-3 sm:px-6 sm:py-5 md:flex-none md:px-0 md:py-3">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
          aria-label={language === "en" ? `View ${product.name}` : `${product.name} အသေးစိတ်ကြည့်ရန်`}
          className="relative flex aspect-[4/5] min-h-0 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] bg-white p-3 sm:rounded-2xl sm:p-5 md:aspect-[5/4] md:h-auto md:rounded-2xl md:p-4 lg:aspect-[4/3] lg:p-4"
        >
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 767px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="relative z-[1] h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>
      </div>
      <div className="flex items-end justify-between gap-2 border-t border-[#E5E5E5] px-0 py-3 sm:px-6 sm:py-4 md:flex-1 md:px-0 md:pb-0 md:pt-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClick();
            }}
            className="block min-h-0 w-full cursor-pointer text-left font-normal"
          >
            <span className="line-clamp-2 text-[13px] leading-[1.4] tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4 sm:text-[14px] md:text-[13px] md:leading-[1.35]">
              {product.name}
            </span>
          </button>
          <p
            className="mt-1 text-[11px] text-[#737373] md:mt-0.5 md:truncate"
            title={unitValue ? `${brandConfig.niche.unitLabel[language]}: ${unitValue}` : undefined}
          >
            {subtitle}
          </p>
        </div>
        <span className="shrink-0 text-right text-[12px] sm:text-[13px] md:text-[13px]">
          <strong className="block font-semibold text-[#111111]">{money(pricing.effectivePrice)}</strong>
        </span>
      </div>
    </article>
  );
}

function ProductModal({
  product,
  language,
  onClose,
  onAdd,
}: {
  product: Product;
  language: Language;
  onClose: () => void;
  onAdd: (product: Product, quantity: number, variant?: ProductVariant) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(() => variants[0]?.id ?? "");
  const selectedVariant = variants.find((item) => item.id === selectedVariantId) ?? variants[0];
  const maxStock = selectedVariant?.stock ?? product.stock;
  const pricing = getEffectivePricing(product, quantity, selectedVariant?.priceDelta ?? 0);
  const isOnSale = pricing.effectivePrice < pricing.basePrice;
  const unitValue = product.volume?.trim();
  const spec1Items = (product.benefits ?? []).filter((item) => item.trim());
  const spec2Items = (product.ingredients ?? []).filter((item) => item.trim());
  const hasSpecs = spec1Items.length > 0 || spec2Items.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-2 backdrop-blur-sm isolate sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[1020px]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E6E2DC] bg-white text-[#1A1918] transition-colors hover:bg-[#FAF8F5]"
          aria-label={language === "en" ? "Close product details" : "ထုတ်ကုန်အသေးစိတ် ပိတ်ရန်"}
        >
          <X size={18} strokeWidth={1.5} />
        </button>
        <div className="grid max-h-[calc(100dvh-32px)] overflow-y-auto rounded-2xl border border-[#E6E2DC] bg-white text-[#1A1918] shadow-2xl isolate md:grid-cols-2">
          <div className="flex min-h-[260px] items-center justify-center border-b border-[#E6E2DC] bg-white p-4 sm:min-h-[380px] sm:p-8 md:min-h-[620px] md:border-b-0 md:border-r md:p-10">
            <div className="relative flex h-full max-h-[460px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E6E2DC] bg-white p-5 sm:p-8">
              <img
                src={product.image_url}
                alt={product.name}
                decoding="async"
                sizes="(max-width: 768px) 90vw, 460px"
                className="relative h-auto max-h-[380px] w-auto max-w-full object-contain"
              />
            </div>
          </div>
          <div className="flex flex-col justify-between bg-white p-5 text-[#1A1918] sm:p-7 md:p-12">
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                {[
                  categoryLabel(product.category, language),
                  unitValue ? `${brandConfig.niche.unitLabel[language]}: ${unitValue}` : "",
                ]
                  .filter(Boolean)
                  .join(" / ")}
              </p>
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E6E2DC] bg-white p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div>
                  <h2
                    id="product-modal-title"
                    className={`text-2xl tracking-[-0.04em] text-[#1A1918] sm:text-3xl md:text-4xl${language === "mm" ? " md:leading-[1.45] md:tracking-normal" : ""}`}
                  >
                    {product.name}
                  </h2>
                </div>
                <div className="shrink-0 text-left text-sm sm:pt-1 sm:text-right">
                  <strong className="block font-semibold text-[#1A1918]">
                    {money(pricing.effectivePrice)}
                  </strong>
                  {isOnSale && (
                    <span className="mt-0.5 block text-xs text-[#737373] line-through">
                      {money(pricing.basePrice)}
                    </span>
                  )}
                </div>
              </div>
              <p
                className={`mt-6 max-w-[38ch] text-sm text-[#4A4744] ${language === "mm" ? "font-normal leading-[1.7] tracking-normal" : "leading-[1.6]"}`}
              >
                {localizedCopy(product.description, language)}
              </p>
              {variants.length > 0 && (
                <div className="mt-6">
                  <p
                    className={`text-[10px] text-[#737373] ${language === "mm" ? "font-normal tracking-normal" : "uppercase tracking-[0.1em]"}`}
                  >
                    {language === "en" ? "Select option" : "ရွေးချယ်ရန်"}
                  </p>
                  <div
                    className="mt-2.5 flex flex-wrap gap-2"
                    role="radiogroup"
                    aria-label={language === "en" ? "Product options" : "ထုတ်ကုန် ရွေးချယ်စရာများ"}
                  >
                    {variants.map((variant) => {
                      const active = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setSelectedVariantId(variant.id);
                            const nextMax = variant.stock ?? product.stock;
                            if (nextMax > 0) setQuantity((q) => Math.min(q, nextMax));
                          }}
                          className={`min-h-10 rounded-full border px-3.5 py-2 text-xs transition-colors ${language === "mm" ? "font-normal leading-[1.7] tracking-normal" : "font-medium"} ${
                            active
                              ? "border-brand bg-brand text-white"
                              : "border-[#E6E2DC] bg-white text-[#1A1918] hover:border-brand"
                          }`}
                        >
                          {variant.label}
                          {variant.priceDelta !== 0
                            ? ` (${variant.priceDelta > 0 ? "+" : ""}${variant.priceDelta.toLocaleString("en-US")})`
                            : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-full border border-[#E6E2DC] bg-white px-3 py-1.5 text-[11px] text-[#1A1918] ${language === "mm" ? "font-normal leading-[1.7] tracking-normal" : ""}`}
                  >
                    {tagLabel(tag, language)}
                  </span>
                ))}
              </div>
              {hasSpecs && (
                <div
                  className={`mt-8 grid grid-cols-1 gap-6 border-t border-[#E6E2DC] pt-6 sm:mt-9 sm:gap-8 ${
                    spec1Items.length > 0 && spec2Items.length > 0 ? "sm:grid-cols-2" : ""
                  }`}
                >
                  {spec1Items.length > 0 && (
                    <InfoBlock
                      title={brandConfig.niche.spec1Label[language]}
                      items={spec1Items}
                      language={language}
                    />
                  )}
                  {spec2Items.length > 0 && (
                    <InfoBlock
                      title={brandConfig.niche.spec2Label[language]}
                      items={spec2Items}
                      language={language}
                    />
                  )}
                </div>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-3 sm:mt-10">
              <div className="flex items-center border border-[#E6E2DC] bg-white text-[#1A1918]">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="cursor-pointer p-3"
                  aria-label={language === "en" ? "Decrease quantity" : "အရေအတွက် လျှော့ရန်"}
                >
                  <Minus size={14} strokeWidth={1.5} />
                </button>
                <span className="w-8 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(Math.max(1, maxStock), quantity + 1))}
                  className="cursor-pointer p-3"
                  aria-label={language === "en" ? "Increase quantity" : "အရေအတွက် တိုးရန်"}
                >
                  <Plus size={14} strokeWidth={1.5} />
                </button>
              </div>
              <button
                type="button"
                disabled={maxStock <= 0}
                onClick={() => onAdd(product, quantity, selectedVariant)}
                className="flex-1 cursor-pointer bg-[#1A1918] px-5 py-4 text-sm font-medium tracking-normal text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {maxStock <= 0
                  ? language === "en"
                    ? "OUT OF STOCK"
                    : "လက်ကျန်ကုန်"
                  : language === "en"
                    ? "Add to cart"
                    : "ဈေးခြင်းထဲထည့်ရန်"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoBlock({
  title,
  items,
  language,
}: {
  title: string;
  items: string[];
  language: Language;
}) {
  if (!items.length) return null;
  const isMm = language === "mm";
  return (
    <div>
      <h3
        className={`text-[10px] text-[#1A1918] ${isMm ? "font-normal tracking-normal" : "uppercase tracking-[0.1em]"}`}
      >
        {title}
      </h3>
      <ul
        className={`mt-4 space-y-2 text-[#4A4744] ${isMm ? "text-[12px] font-normal leading-[1.7] tracking-normal" : "text-[12px] leading-[1.5] sm:text-[11px]"}`}
      >
        {items.map((item) => (
          <li key={item}>— {localizedCopy(item, language)}</li>
        ))}
      </ul>
    </div>
  );
}

function CartDrawer({
  items,
  subtotal,
  language,
  onClose,
  onUpdate,
  onCheckout,
}: {
  items: DemoCartItem[];
  subtotal: number;
  language: Language;
  onClose: () => void;
  onUpdate: (id: string, quantity: number, variantId?: string) => void;
  onCheckout: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/30"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-white${language === "mm" ? " mm-ui" : ""}`}
      >
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-6 py-5">
          <h2
            className={`text-lg tracking-[-0.03em]${language === "mm" ? " md:!leading-[1.45] md:!tracking-normal" : ""}`}
          >
            {language === "en" ? "Your cart" : "သင့်ဈေးခြင်း"}
          </h2>
          <button
            onClick={onClose}
            aria-label={language === "en" ? "Close cart" : "ဈေးခြင်း ပိတ်ရန်"}
          >
            <X size={19} strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <ShoppingBag size={22} strokeWidth={1.5} />
              <p className="text-sm">
                {language === "en" ? "Your cart is empty." : "ဈေးခြင်း ဗလာနေပါသည်။"}
              </p>
              <button
                onClick={onClose}
                className="text-[10px] uppercase tracking-[0.12em] underline underline-offset-4"
              >
                {language === "en" ? "Continue shopping" : "ဆက်လက်စျေးဝယ်ရန်"}
              </button>
            </div>
          ) : (
            items.map(({ product, quantity, variant }) => {
              const pricing = getEffectivePricing(product, quantity, variant?.priceDelta ?? 0);
              return (
                <div
                  key={cartLineKey(product.id, variant?.id)}
                  className="flex gap-4 border-b border-[#E5E5E5] px-6 py-5"
                >
                  <div className="flex h-24 w-20 items-center justify-center bg-white">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full bg-transparent object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="text-sm">
                          {product.name}
                          {product.stock <= 0 && (
                            <span className="ml-2 bg-[#111111] px-2 py-1 text-[10px] font-semibold text-white">
                              {language === "en" ? "OUT OF STOCK" : "လက်ကျန်ကုန်"}
                            </span>
                          )}
                        </p>
                        {variant && (
                          <p className="mt-0.5 text-[11px] text-[#737373]">{variant.label}</p>
                        )}
                      </div>
                      <p className="text-right text-sm">
                        <strong className="block">{money(pricing.lineTotal)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center border border-[#E5E5E5]">
                        <button
                          onClick={() => onUpdate(product.id, quantity - 1, variant?.id)}
                          className="p-2"
                          aria-label={
                            language === "en" ? "Decrease quantity" : "အရေအတွက် လျှော့ရန်"
                          }
                        >
                          <Minus size={12} strokeWidth={1.5} />
                        </button>
                        <span className="w-6 text-center text-[11px]">{quantity}</span>
                        <button
                          onClick={() => onUpdate(product.id, quantity + 1, variant?.id)}
                          className="p-2"
                          aria-label={
                            language === "en" ? "Increase quantity" : "အရေအတွက် တိုးရန်"
                          }
                        >
                          <Plus size={12} strokeWidth={1.5} />
                        </button>
                      </div>
                      <button
                        onClick={() => onUpdate(product.id, 0, variant?.id)}
                        className="text-[10px] uppercase tracking-[0.1em] text-[#737373] underline underline-offset-4"
                      >
                        {language === "en" ? "Remove" : "ဖယ်ရှားရန်"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="border-t border-[#E5E5E5] px-6 py-6">
          <div className="flex justify-between text-sm">
            <span>{language === "en" ? "Subtotal" : "ပစ္စည်းတန်ဖိုး"}</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="mt-3 flex justify-between border-t border-[#E5E5E5] pt-3 text-base font-medium">
            <span>{language === "en" ? "Total" : "စုစုပေါင်း"}</span>
            <span>{money(subtotal)}</span>
          </div>
          <p className="mt-2 text-[10px] leading-[1.5] text-[#737373]">
            {language === "en"
              ? "Shipping and taxes calculated at checkout."
              : "ပို့ဆောင်ခကို အော်ဒါအတည်ပြုချိန်တွင် တွက်ချက်ပါမည်။"}
          </p>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={onCheckout}
            className="mt-6 block w-full bg-brand py-4 text-center text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {language === "en" ? "Checkout" : "အော်ဒါတင်ရန်"}
          </button>
        </div>
      </aside>
    </div>
  );
}
