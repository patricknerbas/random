// One codebase, several brands. Each Vercel project sets NEXT_PUBLIC_BRAND (read at build time, so it works on
// both server and client): Giro for vehicle dealers, Morada for real-estate agents. A brand with a `niche`
// skips the "what do you sell" question and only shows that niche's screens.

export type Brand = {
  id: string;
  name: string; // "Giro"
  niche: string | null; // locked niche (lib/niches.ts), or null to let the store choose
  color: string; // --brand on light backgrounds
  colorDark: string; // --brand on dark backgrounds
  title: string; // browser tab on the home page
  description: string; // search/social preview of the home page
  home: { before: string; em: string; lede: string; steps: [string, string][] };
  emailPlaceholder: string;
  footer: string; // under every showroom: "Quer uma para sua loja?"
};

const BRANDS: Record<string, Brand> = {
  giro: {
    id: "giro", name: "Giro", niche: null, color: "#ff6a1f", colorDark: "#ff7a33",
    title: "Giro · vitrine de carros para o link da bio",
    description: "Monte a vitrine da sua loja de carros em minutos e coloque o link na bio. Fotos, preços e WhatsApp em um só lugar.",
    home: {
      before: "A vitrine da sua loja", em: "no link da bio",
      lede: "Seus carros com fotos, preço e um botão de WhatsApp que já chega com a mensagem pronta. Monte em minutos, direto do celular.",
      steps: [["Crie sua loja", "Nome, cidade, horário e WhatsApp."], ["Cadastre os carros", "Fotos do celular, preço, ano e km."],
        ["Cole o link na bio", "giro/sua-loja: o cliente vê tudo e chama no WhatsApp."]],
    },
    emailPlaceholder: "voce@sualoja.com.br",
    footer: "Quer uma para sua loja?",
  },
  morada: {
    id: "morada", name: "Morada", niche: "imoveis", color: "#0f7a62", colorDark: "#2fbf96",
    title: "Morada · seus imóveis no link da bio",
    description: "A vitrine do corretor no link da bio: fotos, valor, quartos e bairro de cada imóvel, com WhatsApp direto.",
    home: {
      before: "Seus imóveis", em: "no link da bio",
      lede: "Uma vitrine com fotos, valor, quartos e bairro de cada imóvel, e um botão de WhatsApp que já chega dizendo qual imóvel o cliente quer. Feita para o corretor que vende pelo Instagram.",
      steps: [["Crie sua vitrine", "Seu nome, CRECI, cidade e WhatsApp."], ["Cadastre os imóveis", "Fotos do celular, valor, quartos, área e bairro."],
        ["Cole o link na bio", "O cliente filtra por venda, aluguel e quartos, e chama você no WhatsApp."]],
    },
    emailPlaceholder: "voce@email.com",
    footer: "Você é corretor? Crie a sua.",
  },
};

export const BRAND: Brand = BRANDS[process.env.NEXT_PUBLIC_BRAND ?? ""] ?? BRANDS.giro;

/** overrides the stylesheets' --brand color; html:root beats their :root rules */
export const brandCss = `html:root{--brand:${BRAND.color}}`
  + `@media (prefers-color-scheme: dark){html:root:not([data-theme="light"]){--brand:${BRAND.colorDark}}}`
  + `html:root[data-theme="dark"]{--brand:${BRAND.colorDark}}`;
