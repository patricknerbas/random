// Morada's name, colors and home-page copy in one place.

export type Brand = {
  name: string;
  niche: string; // lib/niches.ts
  color: string; // --brand on light backgrounds
  colorDark: string; // --brand on dark backgrounds
  title: string;
  description: string;
  home: { before: string; em: string; lede: string; steps: [string, string][] };
  emailPlaceholder: string;
  footer: string;
};

export const BRAND: Brand = {
  name: "Morada", niche: "imoveis", color: "#0f7a62", colorDark: "#2fbf96",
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
};

/** overrides the stylesheets' --brand color; html:root beats their :root rules */
export const brandCss = `html:root{--brand:${BRAND.color}}`
  + `@media (prefers-color-scheme: dark){html:root:not([data-theme="light"]){--brand:${BRAND.colorDark}}}`
  + `html:root[data-theme="dark"]{--brand:${BRAND.colorDark}}`;
