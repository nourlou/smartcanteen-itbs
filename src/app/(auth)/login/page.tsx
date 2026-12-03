import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { login } from "@/lib/actions/auth";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm p-6">
        <h1 className="font-display text-2xl font-bold">Connexion</h1>
        <p className="mb-5 text-sm text-ink/60">Accédez à votre solde et à vos commandes.</p>
        <ActionForm action={login} className="space-y-4">
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="input" /></div>
          <div><label className="label" htmlFor="pwd">Mot de passe</label><input id="pwd" name="motDePasse" type="password" required autoComplete="current-password" className="input" /></div>
          <button className="btn-primary w-full">Se connecter</button>
        </ActionForm>
        <p className="mt-4 text-sm text-ink/60">Pas encore de compte ? <Link href="/register" className="font-semibold text-brand underline">Créer un compte</Link></p>
      </div>
    </main>
  );
}
