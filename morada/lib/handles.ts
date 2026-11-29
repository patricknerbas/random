// store links live at the site root (/autoprime), so app routes can't be taken
export const RESERVED = new Set(["painel", "entrar", "auth", "api", "sair", "admin", "morada", "_next", "favicon.ico"]);

export const cleanHandle = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9.]/g, "").slice(0, 30);
