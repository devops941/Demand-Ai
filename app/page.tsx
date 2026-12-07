import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";

const MODULES = [
  {
    href: "/upload",
    step: "01",
    title: "Dataset Upload & Validation",
    desc: "Upload a sales CSV, validate columns and values, and store clean records in MongoDB.",
  },
  {
    href: "/explore",
    step: "02",
    title: "Historical Trend Explorer",
    desc: "Inspect sales over time with price, promotion and holiday context in interactive charts.",
  },
  {
    href: "/features",
    step: "03",
    title: "Feature Engineering",
    desc: "Generate lag, rolling-mean, calendar and price-change features used by the models.",
  },
  {
    href: "/models",
    step: "04",
    title: "Prediction Model Management",
    desc: "Run seasonal-naive, moving-average and promotion-aware regression models with backtests.",
  },
  {
    href: "/dashboard",
    step: "05",
    title: "Forecast Comparison & Accuracy",
    desc: "Compare models side by side on MAE, RMSE, MAPE and R² across products.",
  },
  {
    href: "/reports",
    step: "06",
    title: "Executive Report Generation",
    desc: "Aggregate promotion lift, best models and summary stats into an exportable report.",
  },
];

export default function HomePage() {
  return (
    <div>
      <PageHeader
        title="RetailDemand AI"
        description="A promotion-aware product sales forecasting engine. Forecast demand while accounting for price, promotions, holidays and seasonality — end to end, from raw CSV to accuracy report."
      />

      <Card className="relative mb-8 overflow-hidden border-0 bg-gradient-to-br from-brand-950 via-brand-800 to-[#2b1e70] p-7 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-brand-400/15 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-300">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            Promotion-Aware Forecasting Suite
          </span>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
            Upload a dataset, or explore the seeded retail demand data
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-100/90">
            Your CSV needs the columns{" "}
            <code className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-xs text-gold-200">
              date, product, sales, price, promotion, holiday
            </code>
            . New here? Open the upload page to load sample data or jump
            straight into the accuracy dashboard.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/upload"
              className="rounded-xl bg-gradient-to-r from-gold-400 to-amber-400 px-5 py-2.5 text-sm font-bold text-brand-950 shadow-md transition hover:from-gold-300 hover:to-amber-300"
            >
              Upload &amp; Validate →
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              View Accuracy Dashboard
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <Link key={m.href} href={m.href} className="group">
            <Card className="relative h-full overflow-hidden p-6 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-brand-300 group-hover:shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700 ring-1 ring-brand-200/80 transition group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600">
                  {m.step}
                </span>
                <span className="text-xs font-semibold text-brand-500 opacity-0 transition group-hover:opacity-100">
                  Open →
                </span>
              </div>
              <h3 className="text-base font-bold tracking-tight text-slate-900 group-hover:text-brand-800">
                {m.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                {m.desc}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
