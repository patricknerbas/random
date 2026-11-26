import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/supabase/server";
import Panel from "./Panel";
import "../painel.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel da loja · Giro" };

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
        whatsapp: (dealer.whatsapp ?? "").replace(/^55/, ""), address: dealer.address ?? "",
      } : null}
      cars={(dealer?.cars ?? []).map((c) => ({
        id: c.id, title: c.title, price: c.price, year: c.year, km: c.km, gear: c.gear ?? "Manual", fuel: c.fuel ?? "Flex",
        body: c.body ?? "Hatch", color: c.color ?? "", perks: c.perks, description: c.description ?? "", sold: c.sold,
        photos: c.photos.map((p) => p.path),
      }))}
    />
  );
}
