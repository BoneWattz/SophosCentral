import type { ReactNode } from "react";

export type KpiTone = "blue" | "teal" | "orange" | "purple" | "slate" | "green" | "red";

export interface Kpi {
  label: string;
  value: string | number;
  tone: KpiTone;
  icon: ReactNode; // large, faint, in the card's corner
  sub?: ReactNode; // line under the number
  footer?: ReactNode; // small breakdown under a divider
}

// Summary cards: label, big coloured number, a sub line and a breakdown footer.
export default function KpiCards({ items }: { items: Kpi[] }) {
  return (
    <section className="kpi-grid">
      {items.map((k) => (
        <div className={`card kpi ${k.tone}`} key={k.label}>
          <span className="kpi-ghost" aria-hidden>
            {k.icon}
          </span>
          <div className="kpi-body">
            <span className="kpi-label">{k.label}</span>
            <strong className="kpi-value">{typeof k.value === "number" ? k.value.toLocaleString() : k.value}</strong>
            {k.sub && <span className="kpi-sub">{k.sub}</span>}
          </div>
          {k.footer && <div className="kpi-foot">{k.footer}</div>}
        </div>
      ))}
    </section>
  );
}
