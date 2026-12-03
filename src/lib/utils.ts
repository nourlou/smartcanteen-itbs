export const dt = (n: number) =>
  new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND", minimumFractionDigits: 3 }).format(n);

export const heure = (d: Date | string) =>
  new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export const jour = (d: Date | string) =>
  new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });

export const numero = (id: string) => "#" + id.slice(-4).toUpperCase();

export const STATUTS = ["NOUVELLE", "EN_PREPARATION", "PRETE", "RECUPEREE"] as const;

export const STATUT_LABEL: Record<string, string> = {
  NOUVELLE: "Nouvelle",
  EN_PREPARATION: "En préparation",
  PRETE: "Prête",
  RECUPEREE: "Récupérée",
  ANNULEE: "Annulée",
};

export const ROLE_LABEL: Record<string, string> = {
  ETUDIANT: "Étudiant",
  ENSEIGNANT: "Enseignant",
  PERSONNEL: "Personnel buvette",
  ADMIN: "Administrateur",
};

export const OFFRE_LABEL: Record<string, string> = {
  REDUCTION: "Réduction",
  PRODUIT_OFFERT: "Produit offert",
  BONUS_RECHARGE: "Bonus de recharge",
};

export class UserError extends Error {}
