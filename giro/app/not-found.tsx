import Link from "next/link";
import "./landing.css";

export default function NotFound() {
  return (
    <main className="lp">
      <div className="mark"><i aria-hidden="true" />giro</div>
      <h1>Vitrine não encontrada</h1>
      <p className="lede">Confira se o link está certo. Se a loja mudou de nome, peça o link novo para ela.</p>
      <Link className="btn primary" href="/">Conhecer o Giro</Link>
    </main>
  );
}
