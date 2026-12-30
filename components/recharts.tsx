"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { court } from "@/lib/format";

/** l : étiquette de l'axe ; nom : libellé complet. */
export type Barre = { l: string; nom: string; v: number };
const AXE = { tick: { fontSize: 12, fontWeight: 500, fill: "var(--color-encre-2)" }, tickLine: false, axisLine: false } as const;
const MARGE = { top: 22, right: 16, bottom: 0, left: 0 };
const VAL = { fontSize: 12, fontWeight: 650, fill: "var(--color-encre)" };

function Bulle({ active, payload, dire }: { active?: boolean; payload?: readonly { payload?: Barre }[]; dire: (v: number) => string }) {
  const p = payload?.[0]?.payload;
  return active && p ? <div className="rounded-petit bg-encre px-2.5 py-1.5 text-[.875rem] text-white">{p.nom} : <b>{dire(p.v)}</b></div> : null;
}
export function Courbe({ d, dire }: { d: Barre[]; dire: (v: number) => string }) {
  const max = d.reduce((a, x, i) => (x.v > d[a].v ? i : a), 0), fin = d.length - 1;
  const points = d.map((x, i) => ({ ...x, i }));
  return <div className="h-57.5"><ResponsiveContainer width="100%" height="100%"><AreaChart data={points} margin={MARGE} accessibilityLayer={false}>
    <CartesianGrid vertical={false} stroke="var(--color-trait)" />
    <XAxis dataKey="i" tickFormatter={(i: number) => d[i]?.l ?? ""} {...AXE} interval="preserveStartEnd" minTickGap={14} padding={{ left: 14, right: 14 }} />
    <YAxis {...AXE} width={42} tickFormatter={court} allowDecimals={false} tickCount={5} />
    <Tooltip content={(p) => <Bulle active={p.active} payload={p.payload as never} dire={dire} />} cursor={{ stroke: "var(--color-trait)" }} />
    <Area dataKey="v" type="linear" stroke="var(--color-bissap)" strokeWidth={2} fill="var(--color-bissap)" fillOpacity={0.1} isAnimationActive={false} activeDot={{ r: 5 }} />
    {[...new Set([max, fin])].map((i) => <ReferenceDot key={i} x={i} y={d[i].v} r={5} fill="var(--color-bissap)" stroke="#fff" strokeWidth={2} label={{ value: court(d[i].v), position: "top", ...VAL }} />)}
  </AreaChart></ResponsiveContainer></div>;
}
export function Histogramme({ d, dire }: { d: Barre[]; dire: (v: number) => string }) {
  const m = Math.max(...d.map((x) => x.v)), i0 = d.findIndex((x) => x.v === m);
  const donnees = d.map((x, i) => ({ ...x, e: i === i0 ? court(x.v) : "" }));
  return <div className="h-52.5"><ResponsiveContainer width="100%" height="100%"><BarChart data={donnees} margin={MARGE} accessibilityLayer={false}>
    <CartesianGrid vertical={false} stroke="var(--color-trait)" />
    <XAxis dataKey="l" {...AXE} interval="preserveStartEnd" minTickGap={6} />
    <YAxis {...AXE} width={42} tickFormatter={court} allowDecimals={false} tickCount={5} />
    <Tooltip content={(p) => <Bulle active={p.active} payload={p.payload as never} dire={dire} />} cursor={{ fill: "var(--color-fond)" }} />
    <Bar dataKey="v" fill="var(--color-bissap)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}><LabelList dataKey="e" position="top" {...VAL} /></Bar>
  </BarChart></ResponsiveContainer></div>;
}
export function Rond({ d, centre, sous }: { d: { nom: string; v: number; c: string; t: string }[]; centre: string; sous: string }) {
  return <div className="relative"><PieChart width={136} height={136}><Pie data={d} dataKey="v" nameKey="nom" cx="50%" cy="50%" innerRadius={39} outerRadius={64} startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} isAnimationActive={false}>{d.map((x) => <Cell key={x.nom} fill={x.c} />)}</Pie></PieChart>
    <div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><b className="text-[1.375rem] leading-tight">{centre}</b><span className="text-[.75rem] text-encre-2">{sous}</span></div></div>;
}
