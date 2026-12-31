import { useCallback, useEffect, useMemo, useState } from "react";
import {
  TreePine, Link2, Snowflake, CircleDot, Eye, ArrowDownToLine, Copy, Check,
  Sparkles, RotateCcw, QrCode,
} from "lucide-react";
import { toast } from "sonner";
import ChristmasTreeCanvas, { type ViewMode } from "@/components/ChristmasTreeCanvas";
import { TREE_STYLES } from "@/lib/treeStyles";
import { qrPngDataUrl } from "@/lib/qr";
import { cn } from "@/lib/utils";

const DEFAULT_URL = "https://www.youtube.com/";

function Toggle({ checked, onChange, label, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-left transition hover:bg-white/[0.08]"
    >
      <span className="flex items-center gap-2.5 text-sm font-medium text-emerald-50/90">
        <span className="text-amber-300">{icon}</span>
        {label}
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-amber-400" : "bg-white/20")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

export default function Home() {
  const [url, setUrl] = useState(DEFAULT_URL);
  const [draft, setDraft] = useState(DEFAULT_URL);
  const [styleId, setStyleId] = useState("snowy");
  const [view, setView] = useState<ViewMode>("front");
  const [settledView, setSettledView] = useState<ViewMode>("front");
  const [baubles, setBaubles] = useState(true);
  const [snowfall, setSnowfall] = useState(true);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const style = useMemo(() => TREE_STYLES.find((s) => s.id === styleId) ?? TREE_STYLES[0], [styleId]);
  const effectiveUrl = url.trim() || DEFAULT_URL;

  useEffect(() => {
    document.title = "Christmas QR Tree — youtube.com";
  }, []);

  const applyUrl = () => {
    const v = draft.trim();
    if (!v) { toast.error("Paste a link first"); return; }
    const normalized = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    setUrl(normalized);
    setDraft(normalized);
    toast.success("Tree re-grown from your link");
  };

  const onSettled = useCallback((mode: ViewMode) => setSettledView(mode), []);

  const downloadQr = async () => {
    try {
      setDownloading(true);
      const dataUrl = await qrPngDataUrl(effectiveUrl, 1024);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "christmas-qr-youtube.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success("QR code downloaded — scan it to open YouTube");
    } catch {
      toast.error("Could not generate the QR image");
    } finally {
      setDownloading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed — select the link and copy manually");
    }
  };

  const isTop = view === "top";
  const qrReady = settledView === "top";

  return (
    <div
      className="min-h-screen text-emerald-50 transition-[background] duration-700"
      style={{ background: `linear-gradient(180deg, ${style.sky[0]} 0%, ${style.sky[1]} 100%)` }}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col gap-3 p-3 sm:p-6 lg:flex-row lg:gap-6">
        {/* ---------- control panel ---------- */}
        <aside className="order-2 flex w-full flex-col gap-4 rounded-3xl border border-white/10 bg-black/30 p-4 backdrop-blur-md sm:gap-5 sm:p-6 lg:order-1 lg:w-[340px] lg:shrink-0">
          <header>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400 text-emerald-950 shadow-lg shadow-amber-400/20">
                <TreePine className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div>
                <h1 className="font-display text-xl leading-tight font-semibold tracking-tight text-white sm:text-[22px]">
                  Christmas QR Tree
                </h1>
                <p className="text-xs text-emerald-100/60 sm:text-[13px]">Pick a tree to grow it from your QR code</p>
              </div>
            </div>
          </header>

          {/* link */}
          <section className="flex flex-col gap-2">
            <label htmlFor="qr-link" className="text-[11px] font-semibold tracking-[0.14em] text-amber-200/80 uppercase">
              Your link
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1 focus-within:border-amber-300/60">
              <Link2 className="h-4 w-4 shrink-0 text-emerald-100/50" />
              <input
                id="qr-link"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyUrl()}
                spellCheck={false}
                className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-emerald-100/40"
                placeholder="https://www.youtube.com/"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={applyUrl}
                className="flex-1 rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-amber-300 active:scale-[0.99]"
              >
                Grow tree from link
              </button>
              <button
                type="button"
                onClick={() => { setDraft(DEFAULT_URL); setUrl(DEFAULT_URL); }}
                title="Reset to YouTube.com"
                className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2.5 text-sm text-emerald-50/80 transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" /> YouTube
              </button>
            </div>
            <p className="text-xs leading-relaxed text-emerald-100/50">
              The QR code encodes exactly: <span className="font-mono text-emerald-100/80">{effectiveUrl}</span>
            </p>
          </section>

          {/* styles */}
          <section className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold tracking-[0.14em] text-amber-200/80 uppercase">Tree</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tree style">
              {TREE_STYLES.map((s) => {
                const active = s.id === styleId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStyleId(s.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition active:scale-[0.98]",
                      active
                        ? "border-amber-300 bg-amber-400/15 text-white shadow-[0_0_0_1px_rgba(252,211,77,0.35)]"
                        : "border-white/10 bg-white/[0.04] text-emerald-50/80 hover:bg-white/[0.09]",
                    )}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border border-white/25 shadow-inner"
                      style={{ background: `linear-gradient(145deg, ${s.foliage[0]}, ${s.foliage[2]})` }}
                    />
                    <span className="font-medium">{s.name}</span>
                    {active && <Check className="ml-auto h-4 w-4 text-amber-300" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* toggles */}
          <section className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold tracking-[0.14em] text-amber-200/80 uppercase">Decorations</span>
            <Toggle checked={baubles} onChange={setBaubles} label="Baubles" icon={<CircleDot className="h-4.5 w-4.5" />} />
            <Toggle checked={snowfall} onChange={setSnowfall} label="Snowfall" icon={<Snowflake className="h-4.5 w-4.5" />} />
          </section>

          {/* view switch */}
          <section className="mt-auto flex flex-col gap-3">
            <div className="grid grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="View">
              <button
                type="button"
                role="tab"
                aria-selected={!isTop}
                onClick={() => setView("front")}
                className={cn("flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition", !isTop ? "bg-amber-400 text-emerald-950" : "text-emerald-50/70 hover:text-white")}
              >
                <Eye className="h-4 w-4" /> Front
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isTop}
                onClick={() => setView("top")}
                className={cn("flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition", isTop ? "bg-amber-400 text-emerald-950" : "text-emerald-50/70 hover:text-white")}
              >
                <QrCode className="h-4 w-4" /> Top-down
              </button>
            </div>

            {isTop ? (
              <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="flex items-start gap-2 text-[13px] leading-relaxed text-emerald-50/80">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  {qrReady
                    ? <>That&rsquo;s the tree from above — a pure QR code. Point your phone camera at it to open YouTube.</>
                    : "The tree is flying up into its top-down view…"}
                </p>
                <p className="truncate font-mono text-xs text-amber-200/90">{effectiveUrl}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={downloadQr}
                    disabled={downloading}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    <ArrowDownToLine className="h-4 w-4" /> {downloading ? "Preparing…" : "Download QR"}
                  </button>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-sm text-emerald-50/85 transition hover:bg-white/10"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy link"}
                  </button>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-white/15 px-4 py-3.5 text-center text-[13px] leading-relaxed text-emerald-100/60">
                Switch to <span className="font-semibold text-amber-200">Top-down</span> and watch the tree resolve into a scannable QR code.
              </p>
            )}
          </section>
        </aside>

        {/* ---------- stage ---------- */}
        <main className="relative order-1 flex-1 lg:order-2">
          <div className="relative h-[52svh] min-h-[340px] w-full overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/50 lg:h-[calc(100vh-120px)] lg:min-h-[560px] lg:max-h-[860px]">
            <ChristmasTreeCanvas
              style={style}
              url={effectiveUrl}
              view={view}
              showBaubles={baubles}
              snowfall={snowfall}
              onMorphSettled={onSettled}
            />
            {/* status pill */}
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2 text-[13px] font-medium text-emerald-50/90 backdrop-blur-md">
                {isTop ? (
                  qrReady ? (
                    <><QrCode className="h-4 w-4 text-amber-300" /> Top-down · scannable QR for youtube.com</>
                  ) : (
                    <><Sparkles className="h-4 w-4 animate-pulse text-amber-300" /> Rising to the top-down view…</>
                  )
                ) : (
                  <><TreePine className="h-4 w-4 text-amber-300" /> {style.name} tree · grows into a QR from above</>
                )}
              </div>
            </div>
            {/* front-view CTA hint */}
            {!isTop && (
              <button
                type="button"
                onClick={() => setView("top")}
                className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-semibold text-emerald-950 shadow-lg shadow-black/30 transition hover:bg-amber-300 active:scale-[0.98] sm:top-4 sm:right-4 sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]"
              >
                <QrCode className="h-4 w-4" /> See the QR from above
              </button>
            )}
            {isTop && (
              <button
                type="button"
                onClick={() => setView("front")}
                className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/70 active:scale-[0.98] sm:top-4 sm:right-4 sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]"
              >
                <TreePine className="h-4 w-4" /> Back to the tree
              </button>
            )}
          </div>
          <p className="hidden pt-3 text-center text-xs text-emerald-100/40 sm:block lg:text-left">
            Made with Manus · The top-down QR is a standard black-on-white code (error-correction level M), so any phone camera can read it.
          </p>
        </main>
      </div>
    </div>
  );
}
