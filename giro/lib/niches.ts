// Giro niches: everything that differs between a car dealer, a motorcycle shop, a phone reseller or a real-estate
// agent lives here: the item's fields, the showroom filters, the labels and the photo tips.
// The panel, the showroom and the server validation are all built from these definitions,
// so a new niche is one more entry in NICHES (no database change: item fields are stored in Car.specs).

export type Specs = Record<string, string | number>;

export type Field = {
  key: string;
  label: string;
  kind: "int" | "money" | "select" | "text";
  options?: string[]; // select
  unit?: [string, string]; // int: singular / plural suffix, e.g. ["quarto", "quartos"]; same word twice for "km", "cc"…
  thousands?: boolean; // int: show 72.000 instead of 72000
  max?: number; // int/money: largest value accepted; text: max length
  placeholder?: string;
  wide?: boolean; // takes a full row in the panel form
};

export type Niche = {
  id: string;
  name: string; // "Carros": store type in the panel, nav label
  one: string; // "carro"
  many: string; // "carros"
  female?: boolean; // "a moto": changes "no/na", "o/a", "vendido/vendida"
  available: [string, string]; // pill / tab: "À venda"
  gone: [string, string]; // "Vendido" / "Vendidos"
  priceLabel: string;
  pricePlaceholder: string;
  titlePlaceholder: string;
  perksPlaceholder: string;
  descPlaceholder: string;
  tips: string[];
  fields: Field[];
  inName?: string[]; // field keys added after the title: "Onix 1.0 LT 2019"
  inTile: string[]; // field keys under the price on the grid tile and in the panel list
  filters: [string, (it: { price: number; specs: Specs }) => boolean][];
  installments?: "financing" | "card"; // monthly payment hint under the price
  priceSuffix?: (specs: Specs) => string; // "/mês" for rentals
  license?: string; // professional registry shown under the name, e.g. "CRECI"
  profile?: Partial<Profile>;
};

// the store form's words; real-estate agents are a person, not a shop
export type Profile = { tab: string; heading: string; nameLabel: string; namePlaceholder: string; bioPlaceholder: string; whatsappLabel: string; save: string };
const STORE: Profile = {
  tab: "Loja", heading: "Sua loja", nameLabel: "Nome da loja", namePlaceholder: "Ex.: Serra Seminovos",
  bioPlaceholder: "Seminovos revisados, com garantia. Financiamos em até 60x.", whatsappLabel: "WhatsApp da loja", save: "Salvar loja",
};
export const profile = (n: Niche): Profile => ({ ...STORE, ...n.profile });

const YEAR: Field = { key: "year", label: "Ano", kind: "int", max: 2100, placeholder: "2019" };
const KM: Field = { key: "km", label: "Km", kind: "int", thousands: true, unit: ["km", "km"], max: 2_000_000, placeholder: "54.000" };
const COLOR: Field = { key: "color", label: "Cor", kind: "text", max: 20, placeholder: "Prata" };
const has = (k: string, v: string) => (it: { specs: Specs }) => it.specs[k] === v;
const atLeast = (k: string, n: number) => (it: { specs: Specs }) => Number(it.specs[k] || 0) >= n;

export const NICHES: Niche[] = [
  {
    id: "carros", name: "Carros", one: "carro", many: "carros",
    available: ["À venda", "À venda"], gone: ["Vendido", "Vendidos"], priceLabel: "Preço (R$)", pricePlaceholder: "58.900",
    titlePlaceholder: "Ex.: Onix 1.0 LT, Corolla 2.0 XEi",
    perksPlaceholder: "Único dono\nRevisões em dia\nIPVA pago",
    descPlaceholder: "Estado do carro, opcionais, histórico…",
    tips: ["Boas fotos: frente, traseira, laterais, interior, painel com km, motor e porta-malas."],
    fields: [
      YEAR, KM,
      { key: "gear", label: "Câmbio", kind: "select", options: ["Manual", "Automático", "CVT"] },
      { key: "fuel", label: "Combustível", kind: "select", options: ["Flex", "Gasolina", "Diesel", "Híbrido", "Elétrico"] },
      { key: "body", label: "Carroceria", kind: "select", options: ["Hatch", "Sedã", "SUV", "Picape", "Outro"] },
      COLOR,
    ],
    inName: ["year"], inTile: ["year", "km"],
    filters: [["Todos", () => true], ["Sedã", has("body", "Sedã")], ["Hatch", has("body", "Hatch")], ["SUV", has("body", "SUV")],
      ["Picape", has("body", "Picape")], ["Até R$ 60 mil", (c) => c.price <= 60000], ["Automático", has("gear", "Automático")]],
    installments: "financing",
  },
  {
    id: "motos", name: "Motos", one: "moto", many: "motos", female: true,
    available: ["À venda", "À venda"], gone: ["Vendida", "Vendidas"], priceLabel: "Preço (R$)", pricePlaceholder: "14.900",
    titlePlaceholder: "Ex.: Honda CG 160 Fan, Yamaha Fazer 250",
    perksPlaceholder: "Único dono\nManual e chave reserva\nPneus novos",
    descPlaceholder: "Estado da moto, acessórios, revisões…",
    tips: ["Boas fotos: as duas laterais, frente, traseira, painel com km, motor e pneus."],
    fields: [
      YEAR, KM,
      { key: "cc", label: "Cilindradas", kind: "int", unit: ["cc", "cc"], max: 3000, placeholder: "160" },
      { key: "style", label: "Estilo", kind: "select", options: ["Street", "Trail", "Scooter", "Esportiva", "Custom", "Touring", "Outro"] },
      { key: "fuel", label: "Combustível", kind: "select", options: ["Flex", "Gasolina", "Elétrica"] },
      COLOR,
    ],
    inName: ["year"], inTile: ["year", "km"],
    filters: [["Todas", () => true], ["Até 160 cc", (m) => Number(m.specs.cc || 0) > 0 && Number(m.specs.cc) <= 160],
      ["Acima de 300 cc", atLeast("cc", 301)], ["Scooter", has("style", "Scooter")], ["Trail", has("style", "Trail")],
      ["Até R$ 20 mil", (m) => m.price <= 20000]],
    installments: "financing",
  },
  {
    id: "celulares", name: "Celulares", one: "celular", many: "celulares",
    available: ["À venda", "À venda"], gone: ["Vendido", "Vendidos"], priceLabel: "Preço (R$)", pricePlaceholder: "2.899",
    titlePlaceholder: "Ex.: iPhone 13, Galaxy S23",
    perksPlaceholder: "Nunca aberto\nCom caixa e cabo\nNota fiscal",
    descPlaceholder: "Estado da tela e da carcaça, o que acompanha…",
    tips: ["Boas fotos: frente com a tela acesa, traseira, laterais e a tela de saúde da bateria."],
    fields: [
      { key: "brand", label: "Marca", kind: "select", options: ["Apple", "Samsung", "Xiaomi", "Motorola", "Outra"] },
      { key: "storage", label: "Armazenamento", kind: "select", options: ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"] },
      { key: "battery", label: "Saúde da bateria", kind: "int", unit: ["%", "%"], max: 100, placeholder: "89" },
      { key: "condition", label: "Estado", kind: "select", options: ["Novo", "Vitrine", "Excelente", "Bom", "Com marcas de uso"] },
      { key: "warranty", label: "Garantia", kind: "text", max: 20, placeholder: "3 meses" },
      COLOR,
    ],
    inName: ["storage"], inTile: ["battery", "condition"],
    filters: [["Todos", () => true], ["iPhone", has("brand", "Apple")], ["Samsung", has("brand", "Samsung")],
      ["256 GB ou mais", (c) => ["256 GB", "512 GB", "1 TB"].includes(String(c.specs.storage))], ["Bateria 85%+", atLeast("battery", 85)],
      ["Até R$ 2 mil", (c) => c.price <= 2000]],
    installments: "card",
  },
  {
    id: "imoveis", name: "Imóveis", one: "imóvel", many: "imóveis",
    available: ["Disponível", "Disponíveis"], gone: ["Negociado", "Negociados"], priceLabel: "Valor (R$)", pricePlaceholder: "389.000",
    titlePlaceholder: "Ex.: Apartamento 2 quartos no Centro",
    perksPlaceholder: "Aceita financiamento\nSol da manhã\nPortaria 24h",
    descPlaceholder: "Localização, estado do imóvel, condomínio, o que fica…",
    tips: ["Boas fotos: fachada, sala, cozinha, quartos, banheiros, vista e área comum."],
    fields: [
      { key: "deal", label: "Negócio", kind: "select", options: ["Venda", "Aluguel"] },
      { key: "type", label: "Tipo", kind: "select", options: ["Apartamento", "Casa", "Terreno", "Sala comercial", "Outro"] },
      { key: "area", label: "Área", kind: "int", unit: ["m²", "m²"], thousands: true, max: 1_000_000, placeholder: "68" },
      { key: "bedrooms", label: "Quartos", kind: "int", unit: ["quarto", "quartos"], max: 50, placeholder: "2" },
      { key: "bathrooms", label: "Banheiros", kind: "int", unit: ["banheiro", "banheiros"], max: 50, placeholder: "1" },
      { key: "suites", label: "Suítes", kind: "int", unit: ["suíte", "suítes"], max: 50, placeholder: "1" },
      { key: "parking", label: "Vagas", kind: "int", unit: ["vaga", "vagas"], max: 50, placeholder: "1" },
      { key: "condo", label: "Condomínio (R$)", kind: "money", max: 100_000, placeholder: "450" },
      { key: "iptu", label: "IPTU por ano (R$)", kind: "money", max: 1_000_000, placeholder: "1.200" },
      { key: "furnished", label: "Mobília", kind: "select", options: ["Mobiliado", "Semimobiliado", "Sem mobília"] },
      { key: "pets", label: "Aceita pet", kind: "select", options: ["Sim", "Não"] },
      { key: "district", label: "Bairro", kind: "text", max: 40, placeholder: "Centro" },
      { key: "code", label: "Código do imóvel", kind: "text", max: 20, placeholder: "AP-102" },
    ],
    inTile: ["bedrooms", "area", "district"],
    filters: [["Todos", () => true], ["Venda", has("deal", "Venda")], ["Aluguel", has("deal", "Aluguel")],
      ["Apartamento", has("type", "Apartamento")], ["Casa", has("type", "Casa")], ["2+ quartos", atLeast("bedrooms", 2)],
      ["3+ quartos", atLeast("bedrooms", 3)]],
    priceSuffix: (s) => (s.deal === "Aluguel" ? "/mês" : ""),
    license: "CRECI",
    profile: {
      tab: "Perfil", heading: "Seu perfil", nameLabel: "Seu nome ou da imobiliária", namePlaceholder: "Ex.: Ana Souza Corretora",
      bioPlaceholder: "Corretora em Caxias do Sul. Venda e aluguel, atendo pelo WhatsApp.", whatsappLabel: "Seu WhatsApp", save: "Salvar perfil",
    },
  },
];

export const DEFAULT_NICHE = "carros";
export const niche = (id: string | null | undefined): Niche => NICHES.find((n) => n.id === id) ?? NICHES[0];

export const brl = (n: number) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** a field's value as shown to customers: "72.000 km", "3 quartos", "R$ 450", "Automático" */
export function show(f: Field, v: string | number | undefined): string {
  if (v === undefined || v === null || v === "") return "";
  if (f.kind === "money") return brl(Number(v));
  if (f.kind === "int") {
    const n = Number(v);
    const num = f.thousands ? n.toLocaleString("pt-BR") : String(n);
    if (!f.unit) return num;
    const u = n === 1 ? f.unit[0] : f.unit[1];
    return u === "%" ? num + "%" : `${num} ${u}`;
  }
  return String(v);
}

const field = (n: Niche, key: string) => n.fields.find((f) => f.key === key);
/** title plus the fields the niche adds to it: "Onix 1.0 LT 2019", "iPhone 13 128 GB" */
export const itemName = (n: Niche, it: { title: string; specs: Specs }) =>
  [it.title, ...(n.inName ?? []).map((k) => it.specs[k])].filter((v) => v !== undefined && v !== "").join(" ");
/** short line under the price: "2019 · 72.000 km" */
export const tileLine = (n: Niche, it: { specs: Specs }) =>
  n.inTile.map((k) => { const f = field(n, k); return f ? show(f, it.specs[k]) : ""; }).filter(Boolean).join(" · ");
/** every filled field, in order, for the item page */
export const specList = (n: Niche, it: { specs: Specs }) =>
  n.fields.map((f) => {
    // "Quartos: 2", not "Quartos: 2 quartos"
    const plain = f.unit && f.unit[1].toLowerCase() === f.label.toLowerCase() ? { ...f, unit: undefined } : f;
    return [f.label.replace(/ \(R\$\)$/, ""), show(plain, it.specs[f.key])] as const;
  }).filter(([, v]) => v);

/** server side: keep only this niche's fields, with valid values */
export function cleanSpecs(n: Niche, input: unknown): Specs {
  const src = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const out: Specs = {};
  for (const f of n.fields) {
    const v = src[f.key];
    if (f.kind === "int" || f.kind === "money") {
      const num = Math.round(Number(v));
      if (Number.isFinite(num) && num > 0 && num <= (f.max ?? 1e9)) out[f.key] = num;
    } else if (f.kind === "select") {
      if (typeof v === "string" && f.options?.includes(v)) out[f.key] = v;
    } else if (typeof v === "string" && v.trim()) {
      out[f.key] = v.trim().slice(0, f.max ?? 40);
    }
  }
  return out;
}
