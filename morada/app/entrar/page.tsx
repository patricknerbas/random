"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import "../landing.css";
import { BRAND } from "@/lib/brand";

// sign in (and sign up) with a magic link sent by e-mail
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setState("error"); setError("Digite um e-mail válido."); return; }
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=/painel` },
    });
    if (error) {
      setState("error");
      setError(error.status === 429
        ? "Muitos links pedidos em pouco tempo. Use o último link que chegou no seu e-mail ou tente de novo daqui a uma hora."
        : "Não foi possível enviar o link agora. Tente de novo em alguns minutos.");
      return;
    }
    setState("sent");
  }

  return (
    <main className="lp">
      <a className="mark" href="/" style={{ color: "inherit", textDecoration: "none" }}><i aria-hidden="true" />{BRAND.name.toLowerCase()}</a>
      <h1>Entrar no painel</h1>
      <p className="lede">Digite seu e-mail. Enviamos um link para você entrar, sem senha.</p>
      <form className="card" onSubmit={submit} noValidate>
        <label htmlFor="email">E-mail
          <input id="email" type="email" autoComplete="email" inputMode="email" placeholder={BRAND.emailPlaceholder}
            value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "sending" || state === "sent"} />
        </label>
        <button className="btn primary" type="submit" disabled={state === "sending" || state === "sent"}>
          {state === "sending" ? "Enviando…" : "Enviar link de acesso"}
        </button>
        {state === "sent" && <p className="msg ok" role="status">Pronto! Abra o e-mail de {email.trim()} e toque no link para entrar.</p>}
        {state === "error" && <p className="msg bad" role="alert">{error}</p>}
      </form>
      <p className="fine">É a primeira vez? O mesmo link cria sua conta.</p>
    </main>
  );
}
