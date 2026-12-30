import { notFound } from "next/navigation";
import { menuPublic } from "@/lib/menu";
import { Panier } from "./panier";

export const dynamic = "force-dynamic";
export const metadata = { title: "Votre commande", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const m = await menuPublic((await params).slug);
  if (!m) notFound();
  return <Panier slug={m.slug} plats={m.plats} blocage={m.blocage} />;
}
