"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { rechargerSolde } from "@/lib/actions/client";

export function RechargeForm() {
  const [m, setM] = useState("10");
  return (
    <ActionForm action={rechargerSolde} className="card h-fit p-5">
      <label htmlFor="montant" className="label">Montant à ajouter (DT), au choix</label>
      <input id="montant" name="montant" type="number" min={1} max={500} step="0.5" value={m} onChange={(e) => setM(e.target.value)} className="input max-w-40" required />
      <div className="mt-3 flex flex-wrap gap-2">
        {[5, 10, 20, 50].map((v) => <button type="button" key={v} onClick={() => setM(String(v))} className="btn-ghost !py-1">{v} DT</button>)}
      </div>
      <button className="btn-primary mt-4">Recharger</button>
    </ActionForm>
  );
}
