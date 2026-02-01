"""
Initialize the support_system SQLite database and create all required tables.
Run from the backend directory: python Database/init_db.py
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "support_system.db")


def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Merchants
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS merchants (
            id TEXT PRIMARY KEY,
            name TEXT,
            status TEXT,
            created_at TEXT
        )
    """)

    # Migrations (links merchants to migration dates/versions)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            merchant_id TEXT NOT NULL,
            migration_date TEXT,
            script_version TEXT,
            template_version TEXT,
            FOREIGN KEY (merchant_id) REFERENCES merchants(id)
        )
    """)

    # Tickets
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tickets (
            id TEXT PRIMARY KEY,
            merchant_id TEXT,
            status TEXT,
            category TEXT,
            priority TEXT,
            created_at TEXT,
            FOREIGN KEY (merchant_id) REFERENCES merchants(id)
        )
    """)

    # API logs (for signal aggregation)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS api_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            endpoint TEXT,
            timestamp TEXT,
            status_code INTEGER
        )
    """)

    # Webhook events
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS webhook_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT,
            timestamp TEXT,
            delivery_status TEXT
        )
    """)

    # Investigations
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS investigations (
            id TEXT PRIMARY KEY,
            root_cause_category TEXT,
            confidence REAL,
            affected_merchant_count INTEGER,
            status TEXT,
            reasoning_chain TEXT,
            proposed_actions TEXT,
            created_at TEXT,
            updated_at TEXT
        )
    """)

    # Actions (proposed/recommended actions from investigations)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS actions (
            id TEXT PRIMARY KEY,
            investigation_id TEXT NOT NULL,
            action_type TEXT,
            description TEXT,
            risk_level TEXT,
            risk_score REAL,
            status TEXT,
            approval_required INTEGER,
            approval_level TEXT,
            executed_at TEXT,
            result TEXT,
            FOREIGN KEY (investigation_id) REFERENCES investigations(id)
        )
    """)

    conn.commit()
    conn.close()
    print(f"Database initialized at {DB_PATH}")


if __name__ == "__main__":
    init_db()
