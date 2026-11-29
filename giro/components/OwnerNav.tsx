"use client";

import Link from "next/link";
import "./ownernav.css";

// the dealer's fixed bottom menu, Instagram-style. Shown in the panel and, for the logged-in owner, on their own showroom.
const D = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  plusSq: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  store: "M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6",
};
export const NavIcon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

type Active = "cars" | "store" | "showroom";
type Props = {
  active: Active;
  label?: string; // what the store sells: "Carros", "Imóveis"…
  storeLabel?: string; // "Loja", or "Perfil" for a real-estate agent
  handle: string | null;
  // inside the panel these switch screens in place; elsewhere the menu links into the panel
  onCars?: () => void; onNew?: () => void; onStore?: () => void;
};

export default function OwnerNav({ active, label = "Carros", storeLabel = "Loja", handle, onCars, onNew, onStore }: Props) {
  const cur = (a: Active) => (active === a ? "page" : undefined);
  const item = (a: Active | null, label: string, d: string, href: string, fn?: () => void) =>
    fn ? (
      <button type="button" aria-current={a ? cur(a) : undefined} onClick={fn}><NavIcon d={d} /><span>{label}</span></button>
    ) : (
      <Link href={href} aria-current={a ? cur(a) : undefined}><NavIcon d={d} /><span>{label}</span></Link>
    );
  return (
    <nav className="ownernav" aria-label="Menu da loja">
      {item("cars", label, D.grid, "/painel", onCars)}
      {item(null, "Novo", D.plusSq, "/painel?novo=1", onNew)}
      {handle ? item("showroom", "Vitrine", D.eye, `/${handle}`) : <button type="button" disabled><NavIcon d={D.eye} /><span>Vitrine</span></button>}
      {item("store", storeLabel, D.store, "/painel?aba=loja", onStore)}
    </nav>
  );
}
