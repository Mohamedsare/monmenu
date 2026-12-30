"use client";
import { Printer } from "lucide-react";
export const Imprimer = () => <button className="btn ligne plein mt-3" onClick={() => print()}><Printer className="ic" />Imprimer</button>;
