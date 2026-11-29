import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/supabase/server";
import Panel from "./Panel";
import { BRAND } from "@/lib/brand";
import type { Specs } from "@/lib/niches";
import "../painel.css";

export const dynamic = "force-dynamic";
export const metadata = { title: `Painel · ${BRAND.name}` };

export default async function PainelPage() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const dealer = await prisma.dealer.findUnique({
    where: { userId: user.id },
    include: { cars: { orderBy: { updatedAt: "desc" }, include: { photos: { orderBy: { position: "asc" } } } } },
  });
  return (
    <Panel
      userId={user.id}
      email={user.email ?? ""}
      dealer={dealer ? {
        name: dealer.name, handle: dealer.handle, bio: dealer.bio ?? "", city: dealer.city ?? "", hours: dealer.hours ?? "",
        whatsapp: (dealer.whatsapp ?? "").replace(/^55/, ""), address: dealer.address ?? "", niche: dealer.niche, license: dealer.license ?? "",
      } : null}
      cars={(dealer?.cars ?? []).map((c) => ({
        id: c.id, title: c.title, price: c.price, specs: (c.specs ?? {}) as Specs, perks: c.perks, description: c.description ?? "", sold: c.sold,
        photos: c.photos.map((p) => p.path),
      }))}
    />
  );
}
