"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OwnerNav from "@/components/OwnerNav";
import { isOwner } from "./owner";

export type ShowDealer = { name: string; handle: string; bio: string; city: string; hours: string; whatsapp: string; address: string };
export type ShowCar = {
  id: string; title: string; price: number; year: number | null; km: number | null; gear: string | null; fuel: string | null;
  body: string | null; color: string | null; perks: string[]; description: string | null; sold: boolean; photos: string[];
};

const brl = (n: number) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const km = (n: number | null) => (n ? n.toLocaleString("pt-BR") + " km" : "");
const name = (c: ShowCar) => `${c.title}${c.year ? " " + c.year : ""}`;
const FILTERS: [string, (c: ShowCar) => boolean][] = [
  ["Todos", () => true], ["Sedã", (c) => c.body === "Sedã"], ["Hatch", (c) => c.body === "Hatch"], ["SUV", (c) => c.body === "SUV"],
  ["Picape", (c) => c.body === "Picape"], ["Até R$ 60 mil", (c) => c.price <= 60000], ["Automático", (c) => c.gear === "Automático"],
];
const CarIcon = () => (
  <svg viewBox="0 0 100 50" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 38V28q1-5 8-6l12-2 10-9q3-3 8-3h18q5 0 8 3l8 8 10 2q6 1 6 7v10z" /><circle cx="26" cy="38" r="7" fill="currentColor" /><circle cx="76" cy="38" r="7" fill="currentColor" />
  </svg>
);
const ShareIcon = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>);

export default function Showroom({ dealer, cars }: { dealer: ShowDealer; cars: ShowCar[] }) {
  const [filter, setFilter] = useState(0);
  const [tab, setTab] = useState<"sale" | "sold">("sale");
  const [current, setCurrent] = useState<ShowCar | null>(null);
  const [slide, setSlide] = useState(0);
  const [toast, setToast] = useState("");
  const [owner, setOwner] = useState(false);
  useEffect(() => { isOwner(dealer.handle).then(setOwner).catch(() => {}); }, [dealer.handle]);
  const gal = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (t: string) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 3500); };

  const list = cars.filter((c) => (tab === "sold") === c.sold).filter(FILTERS[filter][1]);
  const initials = dealer.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "•";
  const loc = [dealer.city, dealer.hours].filter(Boolean).join(" · ");

  // open/close a car, keeping the browser's back button in step (#car-id)
  const open = useCallback((c: ShowCar, push = true) => {
    setCurrent(c); setSlide(0);
    if (push) history.pushState({ car: c.id }, "", `#${c.id}`);
  }, []);
  const close = useCallback((pop = false) => { setCurrent(null); if (!pop && location.hash) history.back(); }, []);
  useEffect(() => {
    const fromHash = () => { const c = cars.find((x) => x.id === location.hash.slice(1)); if (c) open(c, false); else setCurrent(null); };
    fromHash();
    addEventListener("popstate", fromHash);
    return () => removeEventListener("popstate", fromHash);
  }, [cars, open]);
  useEffect(() => { document.body.classList.toggle("locked", !!current); if (gal.current) gal.current.scrollLeft = 0; }, [current]);

  const step = (d: number) => { const g = gal.current; if (g) g.scrollTo({ left: (slide + d) * g.clientWidth, behavior: "smooth" }); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!current) return; if (e.key === "Escape") close(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  const phone = dealer.whatsapp;
  const wa = (text: string) => {
    if (!phone) { say("Esta loja ainda não cadastrou o WhatsApp."); return; }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const call = () => (phone ? (location.href = "tel:+" + phone) : say("Esta loja ainda não cadastrou o telefone."));
  const map = () => {
    const q = [dealer.address, dealer.city].filter(Boolean).join(", ");
    if (q) window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q), "_blank", "noopener");
    else say("Esta loja ainda não cadastrou o endereço.");
  };
  const share = async (text: string) => {
    const url = location.href;
    if (navigator.share) { try { await navigator.share({ title: dealer.name, text, url }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); say("Link copiado."); } catch { say(url); }
  };

  const specs = current ? ([["Ano", current.year], ["Km", km(current.km)], ["Câmbio", current.gear], ["Combustível", current.fuel], ["Cor", current.color], ["Carroceria", current.body]] as [string, unknown][]).filter(([, v]) => v) : [];

  return (
    <>
      <div className={`page${owner ? " owned" : ""}`}>
        <div className="top">
          <a className="mark" href="/" aria-label="Giro" style={{ color: "inherit", textDecoration: "none" }}><i aria-hidden="true" />giro</a>
          <div className="handle">{dealer.handle}</div>
          <button className="iconbtn" type="button" aria-label="Compartilhar vitrine" onClick={() => share(`Olha a vitrine da ${dealer.name}`)}><ShareIcon /></button>
        </div>
        <section className="profile">
          <div className="row">
            <div className="avatar"><span>{initials}</span></div>
            <div className="stats">
              <div><strong>{cars.filter((c) => !c.sold).length}</strong><span>à venda</span></div>
              <div><strong>{cars.filter((c) => c.sold).length}</strong><span>vendidos</span></div>
              <div><strong>{cars.reduce((n, c) => n + c.photos.length, 0)}</strong><span>fotos</span></div>
            </div>
          </div>
          <div className="who">
            <h1>{dealer.name}</h1>
            {dealer.bio ? <p style={{ whiteSpace: "pre-line" }}>{dealer.bio}</p> : null}
            {loc ? <div className="loc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>{loc}</div> : null}
          </div>
          <div className="actions">
            <button className="btn primary" type="button" onClick={() => wa(`Olá, ${dealer.name}! Vi a vitrine de vocês e quero mais informações.`)}>WhatsApp</button>
            <button className="btn" type="button" onClick={map}>Mapa</button>
            <button className="btn" type="button" aria-label="Ligar" onClick={call}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
            </button>
          </div>
        </section>

        <div className="chips" role="group" aria-label="Filtrar carros">
          {FILTERS.map(([t], i) => <button key={t} className="chip" type="button" aria-pressed={filter === i} onClick={() => setFilter(i)}>{t}</button>)}
        </div>
        <div className="tabs" role="tablist">
          <button className="tab" role="tab" type="button" aria-selected={tab === "sale"} onClick={() => setTab("sale")}>À venda</button>
          <button className="tab" role="tab" type="button" aria-selected={tab === "sold"} onClick={() => setTab("sold")}>Vendidos</button>
        </div>
        <div className="grid" role="tabpanel">
          {list.length ? list.map((c) => (
            <button key={c.id} className="tile" type="button" aria-label={`${name(c)}, ${brl(c.price)}`} onClick={() => open(c)}>
              {c.photos[0] ? <img src={c.photos[0]} alt="" loading="lazy" /> : <span className="ph"><CarIcon />Fotos em breve</span>}
              {c.photos.length > 1 ? <span className="nph">{c.photos.length} fotos</span> : null}
              <span className="price">{brl(c.price)}<small>{[c.year, km(c.km)].filter(Boolean).join(" · ")}</small></span>
              {c.sold ? <span className="sold">VENDIDO</span> : null}
            </button>
          )) : <p className="empty">{cars.length ? "Nenhum carro nesse filtro." : "Esta loja ainda não cadastrou carros."}</p>}
        </div>
        <p className="foot">Vitrine feita com <a href="/">Giro</a>. Quer uma para sua loja?</p>
      </div>

      <section className={`sheet${current ? " open" : ""}`} aria-hidden={!current}>
        {current ? (
          <div className="sheet-inner">
            <div className="sheet-top">
              <button className="iconbtn" type="button" aria-label="Voltar" onClick={() => close()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <b>{name(current)}</b>
              <button className="iconbtn" type="button" aria-label="Compartilhar este carro" onClick={() => share(`${name(current)} por ${brl(current.price)}`)}><ShareIcon /></button>
            </div>
            <div className="galwrap">
              <div className="gal" ref={gal} tabIndex={0} aria-label="Fotos do carro. Deslize para ver mais."
                onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
                {current.photos.length ? current.photos.map((src, i) => <img key={src} src={src} alt={`Foto ${i + 1} de ${current.photos.length}`} loading={i ? "lazy" : "eager"} draggable={false} />)
                  : <div className="nophoto"><CarIcon />Fotos em breve</div>}
              </div>
              {current.photos.length ? <span className="gcount">{slide + 1}/{current.photos.length}</span> : null}
              {current.photos.length > 1 ? (<>
                <button className="garrow prev" type="button" aria-label="Foto anterior" onClick={() => step(-1)}>‹</button>
                <button className="garrow next" type="button" aria-label="Próxima foto" onClick={() => step(1)}>›</button>
              </>) : null}
            </div>
            {current.photos.length > 1 ? <div className="dots" aria-hidden="true">{current.photos.slice(0, 12).map((_, i) => <i key={i} className={i === Math.min(slide, 11) ? "on" : ""} />)}</div> : null}
            <div className="info">
              <div><h2>{name(current)}</h2></div>
              <div className="bigprice">{brl(current.price)}<small>ou ~{brl(Math.round(current.price * 0.8 * 0.0235))}/mês em 60x com 20% de entrada (simulação)</small></div>
              <div className="specs">{specs.map(([k, v]) => <div key={k}><small>{k}</small><b>{String(v)}</b></div>)}</div>
              {current.perks.length ? (<><p className="h3">Destaques</p><ul className="perks">{current.perks.map((p) => <li key={p}>{p}</li>)}</ul></>) : null}
              <p className="h3">Sobre o carro</p>
              <p className="desc">{current.description || "Chame no WhatsApp para receber mais fotos e informações deste carro."}</p>
            </div>
          </div>
        ) : null}
      </section>
      <div className={`cta${current ? " open" : ""}`}>
        <div>
          <button className="btn wa" type="button" onClick={() => current && wa(current.sold
            ? `Olá! Vi o ${name(current)} (vendido). Me avisem quando chegar um parecido.`
            : `Olá! Tenho interesse no ${name(current)} de ${brl(current.price)}${current.km ? ` (${km(current.km)})` : ""}. Ainda está disponível?`)}>
            {current?.sold ? "Avise-me de um parecido" : "Tenho interesse"}
          </button>
          <button className="btn" type="button" onClick={call}>Ligar</button>
        </div>
      </div>
      {toast ? <div className="toast" role="status">{toast}</div> : null}
      {owner && !current ? <OwnerNav active="showroom" handle={dealer.handle} /> : null}
    </>
  );
}
