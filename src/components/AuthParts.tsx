"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

/** Champ e-mail contrôlé : la valeur reste affichée si la connexion échoue. */
export function EmailInput({ id = "email" }: { id?: string }) {
  const [valeur, setValeur] = useState("");
  return (
    <div className="relative">
      <Mail size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
      <input
        id={id} name="email" type="email" required autoComplete="email"
        placeholder="nom@exemple.com" value={valeur} onChange={(e) => setValeur(e.target.value)}
        className="input !py-2.5 !pl-10"
      />
    </div>
  );
}

/** Champ mot de passe avec bouton afficher / masquer. */
export function PasswordInput({ id = "pwd", autoComplete = "current-password" }: { id?: string; autoComplete?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Lock size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
      <input
        id={id} name="motDePasse" type={visible ? "text" : "password"} required autoComplete={autoComplete}
        placeholder="••••••••" className="input !py-2.5 !pl-10 !pr-11"
      />
      <button
        type="button" onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={visible}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/50 hover:bg-ink/5 hover:text-ink"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

/** Bouton d'envoi avec état de chargement (doit être placé DANS le formulaire). */
export function SubmitButton({ children, pendingText = "Connexion…" }: { children: React.ReactNode; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full !py-2.5">
      {pending ? (
        <><Loader2 size={16} className="animate-spin" aria-hidden /> {pendingText}</>
      ) : (
        <>{children} <ArrowRight size={16} aria-hidden /></>
      )}
    </button>
  );
}