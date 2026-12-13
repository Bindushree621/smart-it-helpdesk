import json, os
import joblib
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(title="Help desk ML service")

KB = json.load(open("data/kb.json", encoding="utf-8"))
vec = TfidfVectorizer(stop_words="english").fit([k["problem"] for k in KB])
KB_MATRIX = vec.transform([k["problem"] for k in KB])
MODEL = joblib.load("model.pkl") if os.path.exists("model.pkl") else None

RULES = {
    "Network": ["wifi", "wi-fi", "internet", "network", "vpn", "dns", "ethernet", "router", "lan"],
    "Hardware": ["laptop", "screen", "monitor", "keyboard", "mouse", "printer", "battery", "usb", "fan", "disk"],
    "Software": ["install", "software", "outlook", "excel", "office", "windows", "license", "password", "crash", "error"],
}
PRIORITY = {
    "Critical": ["server down", "everyone", "all users", "outage", "data loss", "ransomware", "virus", "hacked"],
    "High": ["urgent", "asap", "cannot work", "can't work", "client meeting", "deadline", "not turning on", "will not turn on"],
    "Low": ["request", "when possible", "no rush", "minor", "suggestion"],
}

class Ticket(BaseModel):
    title: str
    description: str = ""

def category_of(text: str) -> str:
    if MODEL is not None:
        return str(MODEL.predict([text])[0])
    scores = {c: sum(w in text for w in ws) for c, ws in RULES.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] else "Other"

def priority_of(text: str) -> str:
    for level in ("Critical", "High", "Low"):
        if any(w in text for w in PRIORITY[level]):
            return level
    return "Medium"

@app.post("/predict")
def predict(t: Ticket):
    text = f"{t.title}. {t.description}".lower()
    sims = cosine_similarity(vec.transform([text]), KB_MATRIX)[0]
    top = [i for i in sims.argsort()[::-1][:3] if sims[i] > 0.12]
    return {
        "category": category_of(text),
        "priority": priority_of(text),
        "suggestions": [{"problem": KB[i]["problem"], "solution": KB[i]["solution"]} for i in top],
    }

@app.get("/health")
def health():
    return {"ok": True, "trained_model": MODEL is not None}
