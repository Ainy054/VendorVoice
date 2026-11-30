import sqlite3
from datetime import datetime, date

VALID_KINDS = {"purchase", "sale", "expense", "waste"}

def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(path):
    with connect(path) as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kind TEXT NOT NULL CHECK(kind IN ('purchase','sale','expense','waste')),
            item TEXT NOT NULL,
            quantity REAL NOT NULL,
            unit TEXT NOT NULL,
            amount REAL NOT NULL,
            note TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )""")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at)")

def serialize(row):
    return dict(row)

def add_transaction(path, data):
    kind = str(data["kind"]).strip().lower()
    if kind not in VALID_KINDS:
        raise ValueError("Transaction type must be purchase, sale, expense or waste")
    item = str(data["item"]).strip()[:80]
    unit = str(data["unit"]).strip()[:20]
    if not item or not unit:
        raise ValueError("Item and unit are required")
    quantity, amount = float(data["quantity"]), float(data["amount"])
    timestamp = datetime.now().astimezone().isoformat(timespec="seconds")
    with connect(path) as conn:
        cur = conn.execute(
            "INSERT INTO transactions(kind,item,quantity,unit,amount,note,created_at) VALUES(?,?,?,?,?,?,?)",
            (kind, item, quantity, unit, amount, str(data.get("note",""))[:240], timestamp)
        )
        row = conn.execute("SELECT * FROM transactions WHERE id=?", (cur.lastrowid,)).fetchone()
    return serialize(row)

def list_transactions(path, day):
    with connect(path) as conn:
        rows = conn.execute(
            "SELECT * FROM transactions WHERE substr(created_at,1,10)=? ORDER BY id DESC", (day,)
        ).fetchall()
    return [serialize(row) for row in rows]

def get_summary(path, day):
    rows = list_transactions(path, day)
    totals = {"sales": 0.0, "purchases": 0.0, "expenses": 0.0, "waste": 0.0}
    for row in rows:
        key = {"sale":"sales", "purchase":"purchases", "expense":"expenses", "waste":"waste"}[row["kind"]]
        totals[key] += row["amount"]
    # This is a simple daily cash-flow estimate, not formal accounting profit.
    totals["estimated_net"] = totals["sales"] - totals["purchases"] - totals["expenses"]
    totals["transaction_count"] = len(rows)
    totals["date"] = day
    return totals

def get_stock(path):
    with connect(path) as conn:
        rows = conn.execute("""
            SELECT item, unit,
              SUM(CASE WHEN kind='purchase' THEN quantity ELSE 0 END) -
              SUM(CASE WHEN kind='sale' THEN quantity ELSE 0 END) -
              SUM(CASE WHEN kind='waste' THEN quantity ELSE 0 END) AS available
            FROM transactions GROUP BY lower(item), unit
            HAVING available > 0.0001 ORDER BY item
        """).fetchall()
    return [serialize(row) for row in rows]
