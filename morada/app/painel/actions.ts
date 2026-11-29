"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { cleanHandle, RESERVED } from "@/lib/handles";
import { isExternal, PHOTO_BUCKET } from "@/lib/photos";
import { BRAND } from "@/lib/brand";
import { cleanSpecs, niche, type Specs } from "@/lib/niches";

export type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

const SESSION_EXPIRED = "Sua sessão expirou. Entre de novo.";
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? n : null; };

// ---------- store ----------
export type DealerInput = { name: string; handle: string; bio: string; city: string; hours: string; whatsapp: string; address: string; niche: string; license: string };

export async function saveDealer(input: DealerInput): Promise<Result<{ handle: string }>> {
  const user = await currentUser();
  if (!user) return { ok: false, error: SESSION_EXPIRED };
  const name = str(input.name, 40);
  if (!name) return { ok: false, error: "Coloque seu nome ou o da imobiliária." };
  const handle = cleanHandle(input.handle || name);
  if (handle.length < 3) return { ok: false, error: "O nome no link precisa de pelo menos 3 letras ou números." };
  if (RESERVED.has(handle)) return { ok: false, error: "Esse nome de link é reservado. Escolha outro." };
  const phone = String(input.whatsapp || "").replace(/\D/g, "");
  if (phone && (phone.length < 10 || phone.length > 11)) return { ok: false, error: "WhatsApp incompleto. Use DDD + número." };

  const taken = await prisma.dealer.findUnique({ where: { handle } });
  if (taken && taken.userId !== user.id) return { ok: false, error: "Esse link já está em uso. Escolha outro." };

  const before = await prisma.dealer.findUnique({ where: { userId: user.id } });
  const data = {
    name, handle, bio: str(input.bio, 160) || null, city: str(input.city, 40) || null, hours: str(input.hours, 40) || null,
    whatsapp: phone ? "55" + phone : null, address: str(input.address, 120) || null,
    niche: BRAND.niche,
    license: str(input.license, 20) || null,
  };
  await prisma.dealer.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  if (before && before.handle !== handle) revalidatePath(`/${before.handle}`);
  revalidatePath(`/${handle}`);
  revalidatePath("/painel");
  return { ok: true, handle };
}

// ---------- items (cars, motorcycles, phones, properties…; the table is still called Car) ----------
export type CarInput = {
  id?: string; title: string; price: number; specs: Specs; perks: string[]; description?: string; sold: boolean;
  photos: string[]; // storage paths, cover first
};

async function removePhotos(paths: string[]) {
  paths = paths.filter((p) => !isExternal(p)); // only our own storage files can be deleted
  if (!paths.length) return;
  const supabase = await supabaseServer();
  await supabase.storage.from(PHOTO_BUCKET).remove(paths); // best effort: a leftover file only costs storage
}

export async function saveCar(input: CarInput): Promise<Result<{ id: string }>> {
  const user = await currentUser();
  if (!user) return { ok: false, error: SESSION_EXPIRED };
  const dealer = await prisma.dealer.findUnique({ where: { userId: user.id } });
  if (!dealer) return { ok: false, error: "Preencha seu perfil primeiro." };

  const n = niche(dealer.niche);
  const title = str(input.title, 60), price = int(input.price);
  const photos = (Array.isArray(input.photos) ? input.photos : []).filter((p) => typeof p === "string").slice(0, 30);
  if (!photos.length) return { ok: false, error: "Adicione pelo menos uma foto." };
  if (!title || !price) return { ok: false, error: "Preencha o título e o preço." };

  const data = {
    title, price, specs: cleanSpecs(n, input.specs),
    perks: (Array.isArray(input.perks) ? input.perks : []).map((p) => str(p, 60)).filter(Boolean).slice(0, 8),
    description: str(input.description, 800) || null, sold: !!input.sold,
  };

  let carId = input.id, removed: string[] = [];
  if (carId) {
    const existing = await prisma.car.findFirst({ where: { id: carId, dealerId: dealer.id }, include: { photos: true } });
    if (!existing) return { ok: false, error: `Ess${n.female ? "a" : "e"} ${n.one} não foi encontrad${n.female ? "a" : "o"}.` };
    const kept = new Set(existing.photos.map((p) => p.path));
    // new photos must be the dealer's own uploads; photos the listing already had may stay as they are
    if (photos.some((p) => !kept.has(p) && !p.startsWith(`${user.id}/`))) return { ok: false, error: "Foto inválida. Envie as fotos de novo." };
    removed = existing.photos.map((p) => p.path).filter((p) => !photos.includes(p));
    await prisma.$transaction([
      prisma.car.update({ where: { id: carId }, data }),
      prisma.photo.deleteMany({ where: { carId } }),
      prisma.photo.createMany({ data: photos.map((path, position) => ({ carId: carId!, path, position })) }),
    ]);
  } else {
    if (photos.some((p) => !p.startsWith(`${user.id}/`))) return { ok: false, error: "Foto inválida. Envie as fotos de novo." };
    const car = await prisma.car.create({ data: { ...data, dealerId: dealer.id, photos: { create: photos.map((path, position) => ({ path, position })) } } });
    carId = car.id;
  }
  await removePhotos(removed);
  revalidatePath(`/${dealer.handle}`);
  revalidatePath("/painel");
  return { ok: true, id: carId };
}

export async function deleteCar(id: string): Promise<Result> {
  const user = await currentUser();
  if (!user) return { ok: false, error: SESSION_EXPIRED };
  const car = await prisma.car.findFirst({ where: { id, dealer: { userId: user.id } }, include: { photos: true, dealer: true } });
  if (!car) return { ok: false, error: "Não encontrado. Atualize a página." };
  await prisma.car.delete({ where: { id } });
  await removePhotos(car.photos.map((p) => p.path));
  revalidatePath(`/${car.dealer.handle}`);
  revalidatePath("/painel");
  return { ok: true };
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}
