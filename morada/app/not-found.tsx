import Link from "next/link";
import "./landing.css";
import { BRAND } from "@/lib/brand";

export default function NotFound() {
  return (
    <main className="lp">
      <div className="mark"><i aria-hidden="true" />{BRAND.name.toLowerCase()}</div>
      <h1>Vitrine não encontrada</h1>
      <p className="lede">Confira se o link está certo. Se o nome mudou, peça o link novo.</p>
      <Link className="btn primary" href="/">Conhecer {BRAND.name === "Morada" ? "a" : "o"} {BRAND.name}</Link>
    </main>
  );
}
