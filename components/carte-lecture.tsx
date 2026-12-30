"use client";
import dynamic from "next/dynamic";
export const CarteLecture = dynamic(() => import("./carte"), { ssr: false, loading: () => <div className="attente h-full rounded-none!" /> });
