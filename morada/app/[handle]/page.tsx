import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { photoUrl } from "@/lib/photos";
import { RESERVED } from "@/lib/handles";
import { niche, type Specs } from "@/lib/niches";
import { BRAND } from "@/lib/brand";
import Showroom, { type ShowCar, type ShowDealer } from "./Showroom";
import "../showroom.css";

export const revalidate = 60; // pages refresh within a minute; saves in the panel also revalidate them right away

const load = cache(async (handle: string) => {
  if (RESERVED.has(handle)) return null;
  return prisma.dealer.findUnique({
    where: { handle },
    include: { cars: { orderBy: { updatedAt: "desc" }, include: { photos: { orderBy: { position: "asc" } } } } },
  });
});

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const dealer = await load((await params).handle);
  if (!dealer) return { title: `Vitrine não encontrada · ${BRAND.name}` };
  const forSale = dealer.cars.filter((c) => !c.sold);
  const cover = forSale.find((c) => c.photos[0])?.photos[0];
  const n = niche(dealer.niche);
  const description = dealer.bio || `${forSale.length} ${forSale.length === 1 ? n.one : n.many} ${(forSale.length === 1 ? n.available[0] : n.available[1]).toLowerCase()}${dealer.city ? ` em ${dealer.city}` : ""}. Veja fotos e chame no WhatsApp.`;
  return {
    title: `${dealer.name} · ${BRAND.name}`,
    description,
    openGraph: { title: dealer.name, description, images: cover ? [photoUrl(cover.path)] : [] },
  };
}

export default async function StorePage({ params }: { params: Promise<{ handle: string }> }) {
  const dealer = await load((await params).handle);
  if (!dealer) notFound();
  const d: ShowDealer = {
    name: dealer.name, handle: dealer.handle, bio: dealer.bio ?? "", city: dealer.city ?? "", hours: dealer.hours ?? "",
    whatsapp: dealer.whatsapp ?? "", address: dealer.address ?? "", niche: dealer.niche, license: dealer.license ?? "",
  };
  const cars: ShowCar[] = dealer.cars.map((c) => ({
    id: c.id, title: c.title, price: c.price, specs: (c.specs ?? {}) as Specs,
    perks: c.perks, description: c.description, sold: c.sold, photos: c.photos.map((p) => photoUrl(p.path)),
  }));
  return <Showroom dealer={d} cars={cars} />;
}
