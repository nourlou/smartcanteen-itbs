"""API FastAPI SmartCanteen ML.   Lancer :  uvicorn ml_api:app --port 8000      Docs : http://localhost:8000/docs"""
from pathlib import Path
from typing import List, Optional

import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import ml_core as mc

HERE = Path(__file__).parent
REC = joblib.load(HERE / "models" / "recommender.joblib")
SEG = joblib.load(HERE / "models" / "segmenter.joblib")

app = FastAPI(title="SmartCanteen ITBS - ML", version="1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://smartcanteen-itbs.vercel.app"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SegmentIn(BaseModel):
    depense_DT: float = Field(ge=0)
    commandes: int = Field(ge=0)
    solde_DT: float = Field(ge=0)
    recence_jours: float = Field(ge=0, description="Jours depuis le dernier achat")


class RecoIn(BaseModel):
    favoris: List[str] = Field(default_factory=list, description="Produits préférés, du plus au moins aimé (max 3)")
    depense_DT: float = Field(0, ge=0)
    commandes: int = Field(0, ge=0)
    niveau: str = "BRONZE"                      # BRONZE | SILVER | GOLD | PLATINUM
    solde_DT: Optional[float] = Field(None, ge=0)
    k: int = Field(5, ge=1, le=14)
    filtre_budget: bool = True


@app.get("/health")
def health():
    return {"status": "ok", "segments": list(SEG["names"].values()), "produits": len(mc.ITEMS)}


@app.get("/produits")
def produits():
    return [{"produit": n, "categorie": c, "prix": p} for n, c, p in mc.PRODUITS]


@app.post("/segment")
def segment(f: SegmentIn):
    return mc.segment_of(SEG, f.depense_DT, f.commandes, f.solde_DT, f.recence_jours)


@app.post("/segment/batch")
def segment_batch(items: List[SegmentIn]):
    return [mc.segment_of(SEG, f.depense_DT, f.commandes, f.solde_DT, f.recence_jours) for f in items]


@app.post("/recommend")
def recommend(r: RecoIn):
    inconnus = [p for p in r.favoris if p not in mc.IDX]
    if inconnus:                                 # produits hors catalogue ML : ignorés (pas d'erreur)
        r.favoris = [p for p in r.favoris if p in mc.IDX]
    out = mc.recommend(REC, r.favoris[:3], r.depense_DT, r.commandes, r.niveau, r.solde_DT, r.k, r.filtre_budget)
    return {"favoris": r.favoris[:3], "ignores": inconnus, **out}
