import { notFound } from "next/navigation";
import { menuPublic } from "@/lib/menu";
import { Commander } from "./commander";

export const dynamic = "force-dynamic";
export const metadata = { title: "Où livrer ?", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const m = await menuPublic((await params).slug);
  if (!m) notFound();
  return <Commander slug={m.slug} ville={m.ville} plats={m.plats} blocage={m.blocage} />;
}
