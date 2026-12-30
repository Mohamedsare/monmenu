import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { clientSession } from "./supabase/serveur";
import type { Parametres, Restaurant } from "./types";

export const utilisateur = cache(async () => {
  const sb = await clientSession();
  return (await sb.auth.getUser()).data.user;
});

export const estAdmin = cache(async () => {
  if (!(await utilisateur())) return false;
  const { data } = await (await clientSession()).rpc("est_admin");
  return data === true;
});

export const monRestaurant = cache(async (): Promise<Restaurant> => {
  const u = await utilisateur();
  if (!u) redirect("/connexion");
  const sb = await clientSession();
  const { data, error } = await sb.from("restaurants").select("*").eq("proprietaire_id", u.id).maybeSingle();
  if (error) throw new Error("Lecture du restaurant impossible");
  if (!data) redirect((await estAdmin()) ? "/admin" : "/connexion");
  return data as Restaurant;
});

export const estActif = (r: Restaurant) => !r.suspendu && +new Date(r.acces_jusqu_au) > Date.now();

/** Pages fermées quand l'accès est expiré : l'espace n'affiche alors que l'abonnement. */
export async function restaurantActif() {
  const r = await monRestaurant();
  if (!estActif(r)) redirect("/app");
  return r;
}

export async function exigerAdmin() {
  if (!(await utilisateur())) redirect("/connexion");
  if (!(await estAdmin())) redirect("/app");
}

export const parametres = cache(async (): Promise<Parametres> => {
  const { data, error } = await (await clientSession()).from("parametres").select("*").single();
  if (error) throw new Error("Lecture des réglages impossible");
  return data as Parametres;
});
