"use client";
import { useEffect, useState } from "react";
import { ilYA } from "@/lib/format";

export function IlYA({ date }: { date: string }) {
  const [, tic] = useState(0);
  useEffect(() => { const id = setInterval(() => tic((n) => n + 1), 30_000); return () => clearInterval(id); }, []);
  return <time dateTime={date} suppressHydrationWarning>{ilYA(date)}</time>;
}
