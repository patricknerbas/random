import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { photoUrl } from "@/lib/photos";
import { RESERVED } from "@/lib/handles";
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
  if (!dealer) return { title: "Loja não encontrada · Giro" };
  const forSale = dealer.cars.filter((c) => !c.sold);
  const cover = forSale.find((c) => c.photos[0])?.photos[0];
  const description = dealer.bio || `${forSale.length} carros à venda${dealer.city ? ` em ${dealer.city}` : ""}. Veja fotos e chame no WhatsApp.`;
  return {
    title: `${dealer.name} · Giro`,
    description,
    openGraph: { title: dealer.name, description, images: cover ? [photoUrl(cover.path)] : [] },
  };
}

export default async function StorePage({ params }: { params: Promise<{ handle: string }> }) {
  const dealer = await load((await params).handle);
  if (!dealer) notFound();
  const d: ShowDealer = {
    name: dealer.name, handle: dealer.handle, bio: dealer.bio ?? "", city: dealer.city ?? "", hours: dealer.hours ?? "",
    whatsapp: dealer.whatsapp ?? "", address: dealer.address ?? "",
  };
  const cars: ShowCar[] = dealer.cars.map((c) => ({
    id: c.id, title: c.title, price: c.price, year: c.year, km: c.km, gear: c.gear, fuel: c.fuel, body: c.body, color: c.color,
    perks: c.perks, description: c.description, sold: c.sold, photos: c.photos.map((p) => photoUrl(p.path)),
  }));
  return <Showroom dealer={d} cars={cars} />;
}
