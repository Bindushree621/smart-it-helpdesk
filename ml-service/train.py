"""Train the ticket category classifier: python train.py"""
import csv, joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

with open("data/tickets.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
X = [r["text"] for r in rows]
y = [r["category"] for r in rows]
model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), stop_words="english"),
                      LogisticRegression(max_iter=1000))
model.fit(X, y)
joblib.dump(model, "model.pkl")
print(f"Trained on {len(X)} tickets, saved model.pkl")
