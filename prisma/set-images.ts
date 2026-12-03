import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const dossier = path.join(process.cwd(), "public", "produits");

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const fichiers = fs.existsSync(dossier) ? fs.readdirSync(dossier) : [];
  const parNom = new Map(
    fichiers
      .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
      .map((f) => [slug(f.replace(/\.[^.]+$/, "")), f])
  );

  const produits = await prisma.produit.findMany();
  for (const p of produits) {
    const f = parNom.get(slug(p.nom));
    await prisma.produit.update({ where: { id: p.id }, data: { image: f ? `/produits/${f}` : null } });
    console.log(f ? `OK       ${p.nom} → ${f}` : `MANQUANT ${p.nom} (attendu : ${slug(p.nom)}.jpg)`);
  }
}

main().finally(() => prisma.$disconnect());