"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PHOTO_BUCKET, photoUrl } from "@/lib/photos";
import { cleanHandle } from "@/lib/handles";
import OwnerNav from "@/components/OwnerNav";
import { BRAND } from "@/lib/brand";
import { brl, itemName, niche, NICHES, profile, tileLine, type Field, type Specs } from "@/lib/niches";
import { deleteCar, saveCar, saveDealer, signOut, type DealerInput } from "./actions";

type Car = { id?: string; title: string; price: number; specs: Specs; perks: string[]; description: string; sold: boolean; photos: string[] };
type Props = { userId: string; email: string; dealer: DealerInput | null; cars: Car[] };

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
};
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const EMPTY: Car = { title: "", price: 0, specs: {}, perks: [], description: "", sold: false, photos: [] };

// one input per niche field: numbers get the numeric keypad and 72.000-style grouping, lists become selects
function SpecInput({ f, value, onChange }: { f: Field; value: string | number | undefined; onChange: (v: string | number | undefined) => void }) {
  const id = `spec-${f.key}`;
  const label = f.kind === "int" && f.unit && f.unit[1] !== "%" && f.unit[1] !== f.label.toLowerCase() && !/^(quarto|banheiro|vaga)/.test(f.unit[1]) ? `${f.label} (${f.unit[1]})` : f.kind === "int" && f.unit?.[1] === "%" ? `${f.label} (%)` : f.label;
  return (
    <label className={`f${f.wide ? " wide" : ""}`} htmlFor={id}>{label}
      {f.kind === "select" ? (
        <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
          <option value="">—</option>
          {f.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : f.kind === "text" ? (
        <input id={id} maxLength={f.max ?? 40} placeholder={f.placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} inputMode="numeric" maxLength={12} placeholder={f.placeholder}
          value={value ? (f.thousands || f.kind === "money" ? Number(value).toLocaleString("pt-BR") : String(value)) : ""}
          onChange={(e) => onChange(Number(digits(e.target.value)) || undefined)} />
      )}
    </label>
  );
}

export default function Panel({ userId, email, dealer, cars }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"cars" | "store">(dealer ? "cars" : "store");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (t: string) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2800); };

  // ---------- store ----------
  const [store, setStore] = useState<DealerInput>(dealer ?? { name: "", handle: "", bio: "", city: "", hours: "", whatsapp: "", address: "", niche: BRAND.niche ?? NICHES[0].id, license: "" });
  const n = niche(dealer?.niche ?? store.niche); // the saved store type drives the item screens
  const art = n.female ? "a" : "o";
  const formNiche = niche(store.niche), pf = profile(formNiche);
  const [storeErr, setStoreErr] = useState("");
  const [savingStore, startStore] = useTransition();
  const set = (k: keyof DealerInput, v: string) => setStore((s) => ({ ...s, [k]: v }));
  const link = dealer ? `${typeof location !== "undefined" ? location.origin : ""}/${dealer.handle}` : "";

  function submitStore(e: React.FormEvent) {
    e.preventDefault();
    startStore(async () => {
      const r = await saveDealer({ ...store, whatsapp: digits(store.whatsapp) });
      if (!r.ok) { setStoreErr(r.error); return; }
      setStoreErr(""); say("Salvo."); router.refresh();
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
  const updSpec = (k: string, v: string | number | undefined) => setCar((c) => {
    if (!c) return c;
    const specs = { ...c.specs };
    if (v === undefined || v === "") delete specs[k]; else specs[k] = v;
    return { ...c, specs };
  });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get("aba") === "loja") setTab("store");
    if (q.has("novo")) openEditor();
    if (q.size) history.replaceState(null, "", "/painel");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { document.body.style.overflow = car ? "hidden" : ""; }, [car]);

  function openEditor(c?: Car) {
    if (!dealer) { setTab("store"); say(`Preencha ${pf.heading.toLowerCase()} primeiro.`); return; }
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
      setCar(null); say(`${n.one[0].toUpperCase() + n.one.slice(1)} salv${art}. Já aparece na vitrine.`); router.refresh();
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
      setCar(null); say(`${n.one[0].toUpperCase() + n.one.slice(1)} excluíd${art}.`); router.refresh();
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
          <button className="icon" type="button" aria-label={`Cadastrar ${n.one}`} onClick={() => openEditor()}><Icon d={I.plus} /></button>
          <div className="title">{dealer ? <>@{dealer.handle}</> : <span className="mark"><i aria-hidden="true" />{BRAND.name.toLowerCase()}</span>}</div>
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
                <button className="tab" role="tab" type="button" aria-selected={view === "sale"} onClick={() => setView("sale")}>{n.available[1]} · {sale}</button>
                <button className="tab" role="tab" type="button" aria-selected={view === "sold"} onClick={() => setView("sold")}>{n.gone[1]} · {cars.length - sale}</button>
              </div>
            ) : <h1 style={{ margin: "6px 0 14px" }}>Seus {n.many}</h1>}
            <div className="list">
              {shown.length ? shown.map((c) => (
                <button key={c.id} type="button" className="car" onClick={() => openEditor(c)}>
                  {c.photos[0] ? <img src={photoUrl(c.photos[0])} alt="" /> : <span className="noimg">Sem foto</span>}
                  <span>
                    <b>{itemName(n, c)}</b>
                    <small>{[brl(c.price), tileLine(n, c), `${c.photos.length} foto${c.photos.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span className={`pill${c.sold ? " sold" : ""}`}>{c.sold ? n.gone[0] : n.available[0]}</span>
                </button>
              )) : cars.length ? (
                <p className="muted" style={{ textAlign: "center", padding: "30px 0" }}>{view === "sold" ? `Nenhum ${n.one} ${n.gone[0].toLowerCase()} ainda. Marque “${n.gone[0]}” ao editar.` : `Nenhum ${n.one} ${n.available[0].toLowerCase()} agora. Toque no + para cadastrar.`}</p>
              ) : (
                <div className="empty">
                  <b>Nenhum {n.one} ainda</b>
                  <p className="muted">Cadastre {n.female ? "a primeira" : "o primeiro"} {n.one} com fotos, preço e detalhes. Leva uns 2 minutos.</p>
                  <button className="btn primary" type="button" onClick={() => openEditor()}>Cadastrar {n.female ? "a primeira" : "o primeiro"} {n.one}</button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section>
            <form className="card" onSubmit={submitStore} noValidate>
              <h2>{pf.heading}</h2>
              <label className="f" htmlFor="sName">{pf.nameLabel}<input id="sName" maxLength={40} placeholder={pf.namePlaceholder} value={store.name} onChange={(e) => set("name", e.target.value)} /></label>
{BRAND.niche ? null : (
              <label className="f" htmlFor="sNiche">O que você vende
                <select id="sNiche" value={store.niche} onChange={(e) => set("niche", e.target.value)}>
                  {NICHES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                {dealer && store.niche !== dealer.niche && cars.length ? <span className="opt">Os campos dos itens já cadastrados mudam para os de {niche(store.niche).name.toLowerCase()}. Os dados atuais ficam guardados.</span> : null}
              </label>
              )}
              {formNiche.license ? (
                <label className="f" htmlFor="sLicense">{formNiche.license} <span className="opt">(aparece abaixo do seu nome)</span>
                  <input id="sLicense" maxLength={20} placeholder="12345-F" value={store.license} onChange={(e) => set("license", e.target.value)} />
                </label>
              ) : null}
              <label className="f" htmlFor="sHandle">Nome no link <span className="opt">(letras, números e ponto)</span>
                <input id="sHandle" maxLength={30} autoCapitalize="none" placeholder={cleanHandle(store.name) || cleanHandle(pf.namePlaceholder.replace(/^Ex\.: /, ""))} value={store.handle} onChange={(e) => set("handle", cleanHandle(e.target.value))} />
              </label>
              <label className="f" htmlFor="sBio">Descrição <span className="opt">(aparece no topo da vitrine)</span><textarea id="sBio" maxLength={160} placeholder={pf.bioPlaceholder} value={store.bio} onChange={(e) => set("bio", e.target.value)} /></label>
              <div className="row2">
                <label className="f" htmlFor="sCity">Cidade<input id="sCity" maxLength={40} placeholder="Caxias do Sul · RS" value={store.city} onChange={(e) => set("city", e.target.value)} /></label>
                <label className="f" htmlFor="sHours">Horário<input id="sHours" maxLength={40} placeholder="Seg–Sáb 9h–18h" value={store.hours} onChange={(e) => set("hours", e.target.value)} /></label>
              </div>
              <label className="f" htmlFor="sWhats">{pf.whatsappLabel}<input id="sWhats" inputMode="tel" maxLength={16} placeholder="(54) 99999-0000" value={maskPhone(store.whatsapp)} onChange={(e) => set("whatsapp", digits(e.target.value))} /></label>
              <label className="f" htmlFor="sAddr">Endereço <span className="opt">(para o botão “Mapa”)</span><input id="sAddr" maxLength={120} placeholder="Rua, número, bairro" value={store.address} onChange={(e) => set("address", e.target.value)} /></label>
              {storeErr ? <p className="err" role="alert">{storeErr}</p> : null}
              <button className="btn primary block" type="submit" disabled={savingStore}>{savingStore ? "Salvando…" : pf.save}</button>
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

      <OwnerNav active={tab} label={n.name} storeLabel={profile(n).tab} handle={dealer?.handle ?? null} onCars={() => { setTab("cars"); setMenu(false); }} onNew={() => openEditor()} onStore={() => { setTab("store"); setMenu(false); }} />

      {car ? (
        <>
          <section className="editor" aria-label={`Editar ${n.one}`}>
            <div className="wrap">
              <header>
                <button className="btn" type="button" onClick={cancelEditor} aria-label="Voltar">←</button>
                <h1 style={{ flex: 1 }}>{car.id ? `Editar ${n.one}` : `Nov${art} ${n.one}`}</h1>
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
                      <label className="add"><b>+</b>{car.photos.length ? "Adicionar fotos" : `Adicionar fotos d${art} ${n.one}`}
                        <input type="file" accept="image/*" multiple aria-label="Adicionar fotos" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                      </label>
                    ) : null}
                  </div>
                  <ul className="tips">
                    <li>A primeira foto é a <b>capa</b> da vitrine. Toque em <b>★</b> para trocar a capa e em ‹ › para mudar a ordem.</li>
                    {n.tips.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
                <div className="card">
                  <h2>{n.one[0].toUpperCase() + n.one.slice(1)}</h2>
                  <label className="f" htmlFor="cTitle">Título<input id="cTitle" maxLength={60} placeholder={n.titlePlaceholder} value={car.title} onChange={(e) => upd({ title: e.target.value })} /></label>
                  <label className="f" htmlFor="cPrice">{n.priceLabel}<input id="cPrice" inputMode="numeric" maxLength={13} placeholder={n.pricePlaceholder} value={car.price ? grp(String(car.price)) : ""} onChange={(e) => upd({ price: Number(digits(e.target.value)) || 0 })} /></label>
                  <div className="fields">
                    {n.fields.map((f) => <SpecInput key={f.key} f={f} value={car.specs[f.key]} onChange={(v) => updSpec(f.key, v)} />)}
                  </div>
                </div>
                <div className="card">
                  <h2>Detalhes</h2>
                  <label className="f" htmlFor="cPerks">Destaques <span className="opt">(um por linha)</span>
                    <textarea id="cPerks" placeholder={n.perksPlaceholder} value={car.perks.join("\n")} onChange={(e) => upd({ perks: e.target.value.split("\n") })} />
                  </label>
                  <label className="f" htmlFor="cDesc">Descrição<textarea id="cDesc" maxLength={800} placeholder={n.descPlaceholder} value={car.description} onChange={(e) => upd({ description: e.target.value })} /></label>
                  <label className="toggle" htmlFor="cSold"><input type="checkbox" id="cSold" checked={car.sold} onChange={(e) => upd({ sold: e.target.checked })} /> {n.one[0].toUpperCase() + n.one.slice(1)} {n.gone[0].toLowerCase()}</label>
                </div>
                {car.id ? <button className="btn danger block" type="button" onClick={removeCar} disabled={savingCar}>{armed ? "Toque de novo para excluir" : `Excluir ${n.one}`}</button> : null}
              </form>
            </div>
          </section>
          <div className="savebar">
            <div>
              <button className="btn" type="button" onClick={cancelEditor} disabled={savingCar}>Cancelar</button>
              <button className="btn primary" type="button" onClick={submitCar} disabled={savingCar || !!busy}>{savingCar ? "Salvando…" : "Salvar"}</button>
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
