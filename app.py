import os
from datetime import date
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
from dotenv import load_dotenv
from database import init_db, add_transaction, list_transactions, get_summary, get_stock

load_dotenv()
app = Flask(__name__, static_folder="static", template_folder=".")
app.config["JSON_SORT_KEYS"] = False
CORS(app)

DB_PATH = os.getenv("DATABASE_PATH", "data/thelatally.db")
os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
init_db(DB_PATH)

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "ThelaTally"})

@app.get("/api/transactions")
def transactions():
    day = request.args.get("date", date.today().isoformat())
    return jsonify({"transactions": list_transactions(DB_PATH, day)})

@app.post("/api/transactions")
def create_transaction():
    payload = request.get_json(silent=True) or {}
    required = ["kind", "item", "quantity", "unit", "amount"]
    missing = [key for key in required if payload.get(key) in (None, "")]
    if missing:
        return jsonify({"error": "Missing fields", "fields": missing}), 400
    try:
        quantity = float(payload["quantity"])
        amount = float(payload["amount"])
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity and amount must be numbers"}), 400
    if quantity <= 0 or amount < 0:
        return jsonify({"error": "Quantity must be positive and amount cannot be negative"}), 400
    try:
        record = add_transaction(DB_PATH, payload)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"transaction": record}), 201

@app.get("/api/summary")
def summary():
    day = request.args.get("date", date.today().isoformat())
    return jsonify(get_summary(DB_PATH, day))

@app.get("/api/stock")
def stock():
    return jsonify({"stock": get_stock(DB_PATH)})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "3000")), debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
