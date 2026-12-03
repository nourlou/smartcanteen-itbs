"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "../prisma";
import { createSession, destroySession } from "../auth";
import { isStaff } from "../jwt";

type State = { error?: string; ok?: string } | undefined;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function register(_: State, f: FormData): Promise<State> {
  const nom = str(f, "nom"), prenom = str(f, "prenom"), email = str(f, "email").toLowerCase();
  const pwd = str(f, "motDePasse");
  const role = str(f, "role") === "ENSEIGNANT" ? "ENSEIGNANT" : "ETUDIANT";
  if (!nom || !prenom || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Renseignez votre nom, prénom et un e-mail valide." };
  if (pwd.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "Un compte existe déjà avec cet e-mail." };

  const user = await prisma.user.create({
    data: {
      nom, prenom, email, role,
      motDePasse: await bcrypt.hash(pwd, 10),
      matricule: role === "ETUDIANT" ? str(f, "identifiant") || null : null,
      codeEnseignant: role === "ENSEIGNANT" ? str(f, "identifiant") || null : null,
      abonnement: { create: {} },       // souscription automatique, solde 0
      pointFidelite: { create: {} },
    },
  });
  await createSession(user.id, user.role);
  redirect("/app");
}

export async function login(_: State, f: FormData): Promise<State> {
  const user = await prisma.user.findUnique({ where: { email: str(f, "email").toLowerCase() } });
  if (!user || !user.actif || !(await bcrypt.compare(str(f, "motDePasse"), user.motDePasse)))
    return { error: "E-mail ou mot de passe incorrect." };
  await createSession(user.id, user.role);
  redirect(isStaff(user.role) ? "/staff" : "/app");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
