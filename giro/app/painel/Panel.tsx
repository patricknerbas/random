"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { cleanHandle } from "@/lib/handles";
import { deleteCar, saveCar, saveDealer, signOut, type DealerInput } from "./actions";

type Car = {
  id?: string; title: string; price: number; year: number | null; km: number | null; gear: string; fuel: string; body: string;
  color: string; perks: string[]; description: string; sold: boolean; photos: string[];
};
type Props = { userId: string; email: string; dealer: DealerInput | null; cars: Car[] };

const brl = (n: number) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const digits = (v: string) => String(v || "").replace(/\D/g, "");
const grp = (v: string) => { const d = digits(v); return d ? Number(d).toLocaleString("pt-BR") : ""; };
const maskPhone = (v: string) => {
  const d = digits(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
};

// phone photos are 3-12 MB; the showroom needs ~1600 px
async function shrink(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  const img: { width: number; height: number } & CanvasImageSource = bmp ?? await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Foto inválida")); i.src = URL.createObjectURL(file);
  });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Foto inválida"))), "image/jpeg", quality));
}

const I = {
  plus: "M12 5v14M5 12h14",
  menu: "M4 7h16M4 12h16M4 17h16",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  plusSq: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  store: "M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6",
};
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const EMPTY: Car = { title: "", price: 0, year: null, km: null, gear: "Manual", fuel: "Flex", body: "Hatch", color: "", perks: [], description: "", sold: false, photos: [] };

export default function Panel({ userId, email, dealer, cars }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"cars" | "store">(dealer ? "cars" : "store");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (t: string) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2800); };

  // ---------- store ----------
  const [store, setStore] = useState<DealerInput>(dealer ?? { name: "", handle: "", bio: "", city: "", hours: "", whatsapp: "", address: "" });
  const [storeErr, setStoreErr] = useState("");
  const [savingStore, startStore] = useTransition();
  const set = (k: keyof DealerInput, v: string) => setStore((s) => ({ ...s, [k]: v }));
  const link = dealer ? `${typeof location !== "undefined" ? location.origin : ""}/${dealer.handle}` : "";

  function submitStore(e: React.FormEvent) {
    e.preventDefault();
    startStore(async () => {
      const r = await saveDealer({ ...store, whatsapp: digits(store.whatsapp) });
      if (!r.ok) { setStoreErr(r.error); return; }
      setStoreErr(""); say("Loja salva."); router.refresh();
      if (!dealer) setTab("cars");
    });
  }

  // ---------- car editor ----------
  const [car, setCar] = useState<Car | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [carErr, setCarErr] = useState("");
  const [busy, setBusy] = useState("");
  const [armed, setArmed] = useState(false);
  const [savingCar, startCar] = useTransition();
  const upd = (patch: Partial<Car>) => setCar((c) => (c ? { ...c, ...patch } : c));

  useEffect(() => { document.body.style.overflow = car ? "hidden" : ""; }, [car]);

  function openEditor(c?: Car) {
    if (!dealer) { setTab("store"); say("Cadastre os dados da loja primeiro."); return; }
    setMenu(false);
    setCar(c ? structuredClone(c) : { ...EMPTY }); setAdded([]); setCarErr(""); setArmed(false);
  }
  async function cancelEditor() {
    if (added.length) await supabaseBrowser().storage.from(PHOTO_BUCKET).remove(added); // photos uploaded in an edit that was never saved
    setCar(null);
  }

  async function addFiles(files: FileList | null) {
    if (!files || !files.length || !car) return;
    const supabase = supabaseBrowser();
    const list = [...files].slice(0, 30 - car.photos.length);
    let failed = 0;
    const newPaths: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setBusy(`Enviando foto ${i + 1} de ${list.length}…`);
      try {
        const blob = await shrink(list[i]);
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (error) throw error;
        newPaths.push(path);
      } catch { failed++; }
    }
    setBusy("");
    setAdded((a) => [...a, ...newPaths]);
    setCar((c) => (c ? { ...c, photos: [...c.photos, ...newPaths] } : c));
    if (newPaths.length) setCarErr("");
    if (failed) say(`${failed} foto${failed > 1 ? "s" : ""} não pôde ser enviada. Verifique a internet e tente de novo.`);
  }

  function movePhoto(i: number, to: number | "cover" | "del") {
    if (!car) return;
    const p = [...car.photos], [item] = p.splice(i, 1);
    if (to === "cover") p.unshift(item);
    else if (to !== "del") p.splice(to, 0, item);
    upd({ photos: p });
  }

  function submitCar() {
    if (!car) return;
    if (!car.photos.length) { setCarErr("Adicione pelo menos uma foto."); return; }
    if (!car.title.trim() || !car.price) { setCarErr("Preencha o título e o preço."); return; }
    startCar(async () => {
      const r = await saveCar(car);
      if (!r.ok) { setCarErr(r.error); return; }
      setCar(null); say("Carro salvo. Já aparece na vitrine."); router.refresh();
    });
  }

  function removeCar() {
    if (!car?.id) return;
    if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return; }
    const id = car.id;
    startCar(async () => {
      if (added.length) await supabaseBrowser().storage.from(PHOTO_BUCKET).remove(added);
      const r = await deleteCar(id);
      if (!r.ok) { setCarErr(r.error); return; }
      setCar(null); say("Carro excluído."); router.refresh();
    });
  }

  const sale = cars.filter((c) => !c.sold).length;
  const [view, setView] = useState<"sale" | "sold">("sale");
  const shown = cars.filter((c) => (view === "sold" ? c.sold : !c.sold));
  const [menu, setMenu] = useState(false);
  async function copyLink() {
    setMenu(false);
    try { await navigator.clipboard.writeText(link); say("Link copiado. Cole na bio do Instagram."); } catch { say(link); }
  }

  return (
    <>
      <div className="wrap">
        <header className="ig">
          <button className="icon" type="button" aria-label="Cadastrar carro" onClick={() => openEditor()}><Icon d={I.plus} /></button>
          <div className="title">{dealer ? <>@{dealer.handle}</> : <span className="mark"><i aria-hidden="true" />giro</span>}</div>
          <button className="icon" type="button" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Icon d={I.menu} /></button>
        </header>
        {menu ? (
          <div className="menu" role="menu">
            {dealer ? <button type="button" role="menuitem" onClick={copyLink}>Copiar link da vitrine</button> : null}
            <form action={signOut}><button type="submit" role="menuitem">Sair</button></form>
            <p className="note">Conectado como {email}</p>
          </div>
        ) : null}
        {tab === "cars" ? (
          <section>
            {cars.length ? (
              <div className="tabs" role="tablist">
                <button className="tab" role="tab" type="button" aria-selected={view === "sale"} onClick={() => setView("sale")}>À venda · {sale}</button>
                <button className="tab" role="tab" type="button" aria-selected={view === "sold"} onClick={() => setView("sold")}>Vendidos · {cars.length - sale}</button>
              </div>
            ) : <h1 style={{ margin: "6px 0 14px" }}>Seus carros</h1>}
            <div className="list">
              {shown.length ? shown.map((c) => (
                <button key={c.id} type="button" className="car" onClick={() => openEditor(c)}>
                  {c.photos[0] ? <img src={photoUrl(c.photos[0])} alt="" /> : <span className="noimg">Sem foto</span>}
                  <span>
                    <b>{c.title}{c.year ? ` ${c.year}` : ""}</b>
                    <small>{brl(c.price)}{c.km ? ` · ${c.km.toLocaleString("pt-BR")} km` : ""} · {c.photos.length} foto{c.photos.length === 1 ? "" : "s"}</small>
                  </span>
                  <span className={`pill${c.sold ? " sold" : ""}`}>{c.sold ? "Vendido" : "À venda"}</span>
                </button>
              )) : cars.length ? (
                <p className="muted" style={{ textAlign: "center", padding: "30px 0" }}>{view === "sold" ? "Nenhum carro vendido ainda. Marque “Carro vendido” ao editar um carro." : "Nenhum carro à venda agora. Toque no + para cadastrar."}</p>
              ) : (
                <div className="empty">
                  <b>Nenhum carro ainda</b>
                  <p className="muted">Cadastre o primeiro carro com fotos, preço e detalhes. Leva uns 2 minutos.</p>
                  <button className="btn primary" type="button" onClick={() => openEditor()}>Cadastrar primeiro carro</button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section>
            <form className="card" onSubmit={submitStore} noValidate>
              <h2>Sua loja</h2>
              <label className="f" htmlFor="sName">Nome da loja<input id="sName" maxLength={40} placeholder="Ex.: Serra Seminovos" value={store.name} onChange={(e) => set("name", e.target.value)} /></label>
              <label className="f" htmlFor="sHandle">Nome no link <span className="opt">(letras, números e ponto)</span>
                <input id="sHandle" maxLength={30} autoCapitalize="none" placeholder={cleanHandle(store.name) || "serraseminovos"} value={store.handle} onChange={(e) => set("handle", cleanHandle(e.target.value))} />
              </label>
              <label className="f" htmlFor="sBio">Descrição <span className="opt">(aparece no topo da vitrine)</span><textarea id="sBio" maxLength={160} placeholder="Seminovos revisados, com garantia. Financiamos em até 60x." value={store.bio} onChange={(e) => set("bio", e.target.value)} /></label>
              <div className="row2">
                <label className="f" htmlFor="sCity">Cidade<input id="sCity" maxLength={40} placeholder="Caxias do Sul · RS" value={store.city} onChange={(e) => set("city", e.target.value)} /></label>
                <label className="f" htmlFor="sHours">Horário<input id="sHours" maxLength={40} placeholder="Seg–Sáb 9h–18h" value={store.hours} onChange={(e) => set("hours", e.target.value)} /></label>
              </div>
              <label className="f" htmlFor="sWhats">WhatsApp da loja<input id="sWhats" inputMode="tel" maxLength={16} placeholder="(54) 99999-0000" value={maskPhone(store.whatsapp)} onChange={(e) => set("whatsapp", digits(e.target.value))} /></label>
              <label className="f" htmlFor="sAddr">Endereço <span className="opt">(para o botão “Mapa”)</span><input id="sAddr" maxLength={120} placeholder="Rua, número, bairro" value={store.address} onChange={(e) => set("address", e.target.value)} /></label>
              {storeErr ? <p className="err" role="alert">{storeErr}</p> : null}
              <button className="btn primary block" type="submit" disabled={savingStore}>{savingStore ? "Salvando…" : "Salvar loja"}</button>
            </form>
            {dealer ? (
              <div className="card" style={{ marginTop: 14 }}>
                <h2>Link para a bio</h2>
                <p className="muted" style={{ wordBreak: "break-all" }}>{link}</p>
                <button className="btn" type="button" onClick={copyLink}>Copiar link</button>
              </div>
            ) : null}
          </section>
        )}

      </div>

      <nav className="bottomnav" aria-label="Menu do painel">
        <button type="button" aria-label="Carros" aria-current={tab === "cars" ? "page" : undefined} onClick={() => { setTab("cars"); setMenu(false); }}><Icon d={I.grid} /><span>Carros</span></button>
        <button type="button" aria-label="Novo carro" onClick={() => openEditor()}><Icon d={I.plusSq} /><span>Novo</span></button>
        {dealer ? <a href={`/${dealer.handle}`} target="_blank" rel="noopener" aria-label="Ver minha vitrine"><Icon d={I.eye} /><span>Vitrine</span></a> : <button type="button" disabled aria-label="Vitrine"><Icon d={I.eye} /><span>Vitrine</span></button>}
        <button type="button" aria-label="Loja" aria-current={tab === "store" ? "page" : undefined} onClick={() => { setTab("store"); setMenu(false); }}><Icon d={I.store} /><span>Loja</span></button>
      </nav>

      {car ? (
        <>
          <section className="editor" aria-label="Editar carro">
            <div className="wrap">
              <header>
                <button className="btn" type="button" onClick={cancelEditor} aria-label="Voltar">←</button>
                <h1 style={{ flex: 1 }}>{car.id ? "Editar carro" : "Novo carro"}</h1>
              </header>
              <form noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }} onSubmit={(e) => { e.preventDefault(); submitCar(); }}>
                <div className="card">
                  <h2>Fotos</h2>
                  <div className="photos">
                    {car.photos.map((p, i) => (
                      <div className="ph" key={p}>
                        <img src={photoUrl(p)} alt={`Foto ${i + 1}`} />
                        {i === 0 ? <span className="cover">CAPA</span> : null}
                        <div className="tools">
                          <button type="button" aria-label="Mover para trás" disabled={i === 0} onClick={() => movePhoto(i, i - 1)}>‹</button>
                          <button type="button" aria-label="Usar como capa" disabled={i === 0} onClick={() => movePhoto(i, "cover")}>★</button>
                          <button type="button" aria-label="Remover foto" onClick={() => movePhoto(i, "del")}>✕</button>
                          <button type="button" aria-label="Mover para frente" disabled={i === car.photos.length - 1} onClick={() => movePhoto(i, i + 1)}>›</button>
                        </div>
                      </div>
                    ))}
                    {car.photos.length < 30 ? (
                      <label className="add"><b>+</b>{car.photos.length ? "Adicionar fotos" : "Adicionar fotos do carro"}
                        <input type="file" accept="image/*" multiple aria-label="Adicionar fotos" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                      </label>
                    ) : null}
                  </div>
                  <ul className="tips">
                    <li>A primeira foto é a <b>capa</b> da vitrine. Toque em <b>★</b> para trocar a capa e em ‹ › para mudar a ordem.</li>
                    <li>Boas fotos: frente, traseira, laterais, interior, painel com km, motor e porta-malas.</li>
                  </ul>
                </div>
                <div className="card">
                  <h2>O carro</h2>
                  <label className="f" htmlFor="cTitle">Título<input id="cTitle" maxLength={50} placeholder="Ex.: Onix 1.0 LT, Corolla 2.0 XEi" value={car.title} onChange={(e) => upd({ title: e.target.value })} /></label>
                  <div className="row3">
                    <label className="f" htmlFor="cYear">Ano<input id="cYear" inputMode="numeric" maxLength={4} placeholder="2019" value={car.year ?? ""} onChange={(e) => upd({ year: Number(digits(e.target.value).slice(0, 4)) || null })} /></label>
                    <label className="f" htmlFor="cKm">Km<input id="cKm" inputMode="numeric" maxLength={9} placeholder="54.000" value={car.km ? car.km.toLocaleString("pt-BR") : ""} onChange={(e) => upd({ km: Number(digits(e.target.value)) || null })} /></label>
                    <label className="f" htmlFor="cPrice">Preço (R$)<input id="cPrice" inputMode="numeric" maxLength={11} placeholder="58.900" value={car.price ? grp(String(car.price)) : ""} onChange={(e) => upd({ price: Number(digits(e.target.value)) || 0 })} /></label>
                  </div>
                  <div className="row3">
                    <label className="f" htmlFor="cGear">Câmbio<select id="cGear" value={car.gear} onChange={(e) => upd({ gear: e.target.value })}>{["Manual", "Automático", "CVT"].map((o) => <option key={o}>{o}</option>)}</select></label>
                    <label className="f" htmlFor="cFuel">Combustível<select id="cFuel" value={car.fuel} onChange={(e) => upd({ fuel: e.target.value })}>{["Flex", "Gasolina", "Diesel", "Híbrido", "Elétrico"].map((o) => <option key={o}>{o}</option>)}</select></label>
                    <label className="f" htmlFor="cBody">Carroceria<select id="cBody" value={car.body} onChange={(e) => upd({ body: e.target.value })}>{["Hatch", "Sedã", "SUV", "Picape", "Outro"].map((o) => <option key={o}>{o}</option>)}</select></label>
                  </div>
                  <label className="f" htmlFor="cColor">Cor<input id="cColor" maxLength={20} placeholder="Prata" value={car.color} onChange={(e) => upd({ color: e.target.value })} /></label>
                </div>
                <div className="card">
                  <h2>Detalhes</h2>
                  <label className="f" htmlFor="cPerks">Destaques <span className="opt">(um por linha)</span>
                    <textarea id="cPerks" placeholder={"Único dono\nRevisões em dia\nIPVA pago"} value={car.perks.join("\n")} onChange={(e) => upd({ perks: e.target.value.split("\n") })} />
                  </label>
                  <label className="f" htmlFor="cDesc">Descrição<textarea id="cDesc" maxLength={800} placeholder="Estado do carro, opcionais, histórico…" value={car.description} onChange={(e) => upd({ description: e.target.value })} /></label>
                  <label className="toggle" htmlFor="cSold"><input type="checkbox" id="cSold" checked={car.sold} onChange={(e) => upd({ sold: e.target.checked })} /> Carro vendido</label>
                </div>
                {car.id ? <button className="btn danger block" type="button" onClick={removeCar} disabled={savingCar}>{armed ? "Toque de novo para excluir" : "Excluir carro"}</button> : null}
              </form>
            </div>
          </section>
          <div className="savebar">
            <div>
              <button className="btn" type="button" onClick={cancelEditor} disabled={savingCar}>Cancelar</button>
              <button className="btn primary" type="button" onClick={submitCar} disabled={savingCar || !!busy}>{savingCar ? "Salvando…" : "Salvar carro"}</button>
            </div>
            {carErr ? <p className="err" role="alert" style={{ maxWidth: 608, margin: "6px auto 0" }}>{carErr}</p> : null}
          </div>
        </>
      ) : null}

      {busy ? <div className="busy" role="status">{busy}</div> : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </>
  );
}
