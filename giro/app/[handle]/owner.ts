"use server";

import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/supabase/server";

// the showroom page is cached for everyone, so it asks after loading whether the visitor is this store's owner
export async function isOwner(handle: string): Promise<boolean> {
  const user = await currentUser();
  if (!user) return false;
  const dealer = await prisma.dealer.findUnique({ where: { handle }, select: { userId: true } });
  return dealer?.userId === user.id;
}
