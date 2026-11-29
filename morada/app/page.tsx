import Link from "next/link";
import "./landing.css";
import { BRAND } from "@/lib/brand";

export default function Home() {
  return (
    <main className="lp">
      <div className="mark"><i aria-hidden="true" />{BRAND.name.toLowerCase()}</div>
      <h1>{BRAND.home.before} <em>{BRAND.home.em}</em>.</h1>
      <p className="lede">{BRAND.home.lede}</p>
      <ol className="steps">
        {BRAND.home.steps.map(([t, d], i) => <li key={t}><b>{i + 1}</b><span><strong>{t}</strong>{d}</span></li>)}
      </ol>
      <Link className="btn primary" href="/entrar">Criar minha vitrine</Link>
      <Link className="btn" href="/entrar">Já tenho conta</Link>
    </main>
  );
}
