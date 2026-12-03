import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { register } from "@/lib/actions/auth";

export default function RegisterPage() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md p-6">
        <h1 className="font-display text-2xl font-bold">Créer mon compte</h1>
        <p className="mb-5 text-sm text-ink/60">Votre abonnement prépayé est créé avec le compte. Vous rechargez ensuite le montant de votre choix.</p>
        <ActionForm action={register} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="prenom">Prénom</label><input id="prenom" name="prenom" required className="input" /></div>
            <div><label className="label" htmlFor="nom">Nom</label><input id="nom" name="nom" required className="input" /></div>
          </div>
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required className="input" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="role">Je suis</label>
              <select id="role" name="role" className="input"><option value="ETUDIANT">Étudiant</option><option value="ENSEIGNANT">Enseignant</option></select></div>
            <div><label className="label" htmlFor="identifiant">Matricule / code</label><input id="identifiant" name="identifiant" className="input" /></div>
          </div>
          <div><label className="label" htmlFor="pwd">Mot de passe (8 caractères min.)</label><input id="pwd" name="motDePasse" type="password" minLength={8} required autoComplete="new-password" className="input" /></div>
          <button className="btn-primary w-full">Créer mon compte</button>
        </ActionForm>
        <p className="mt-4 text-sm text-ink/60">Déjà inscrit ? <Link href="/login" className="font-semibold text-brand underline">Se connecter</Link></p>
      </div>
    </main>
  );
}
