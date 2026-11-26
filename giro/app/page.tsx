import Link from "next/link";
import "./landing.css";

export default function Home() {
  return (
    <main className="lp">
      <div className="mark"><i aria-hidden="true" />giro</div>
      <h1>A vitrine da sua loja <em>no link da bio</em>.</h1>
      <p className="lede">Seus carros com fotos, preço e um botão de WhatsApp que já chega com a mensagem pronta. Monte em minutos, direto do celular.</p>
      <ol className="steps">
        <li><b>1</b><span><strong>Crie sua loja</strong>Nome, cidade, horário e WhatsApp.</span></li>
        <li><b>2</b><span><strong>Cadastre os carros</strong>Fotos do celular, preço, ano e km.</span></li>
        <li><b>3</b><span><strong>Cole o link na bio</strong>giro/sua-loja: o cliente vê tudo e chama no WhatsApp.</span></li>
      </ol>
      <Link className="btn primary" href="/entrar">Criar minha vitrine</Link>
      <Link className="btn" href="/entrar">Já tenho conta</Link>
    </main>
  );
}
