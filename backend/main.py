"""
FastAPI Backend for Self-Healing Support Agent
Includes LLM integration for reasoning and decision making
"""
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional, Any
import sqlite3
from datetime import datetime, timedelta
import json
import google.generativeai as genai
import os
from collections import defaultdict

from data_generator import generate_random_signals, SignalType, SeverityLevel

app = FastAPI(title="Self-Healing Support Agent API")

# Map data_generator types to frontend-compatible signal types
SIGNAL_TYPE_MAP = {
    SignalType.SUPPORT_TICKET: "ticket",
    SignalType.API_FAILURE: "api",
    SignalType.MIGRATION_ERROR: "migration",
    SignalType.CONFIG_MISMATCH: "error",
    SignalType.PERFORMANCE_DEGRADATION: "error",
}

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection helper
def get_db():
    # Try multiple possible database locations
    possible_paths = [
        'Database/support_system.db',  # When running from project root
        '../Database/support_system.db',  # When running from backend folder
        'database/support_system.db',  # Lowercase variant
        '../database/support_system.db'  # Lowercase from backend
    ]
    
    db_path = None
    for path in possible_paths:
        if os.path.exists(path):
            db_path = path
            break
    
    if db_path is None:
        # Create Database folder if it doesn't exist
        os.makedirs('Database', exist_ok=True)
        db_path = 'Database/support_system.db'
        print(f"⚠️  Database not found. Creating new database at: {db_path}")
        print(f"   Please run: python Database/init_db.py to populate with sample data")
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

# Pydantic models
class SignalData(BaseModel):
    type: str
    count: int
    details: Dict[str, Any]

class Hypothesis(BaseModel):
    category: str
    description: str
    likelihood: float
    evidence_for: List[str]
    evidence_against: List[str]
    confidence: float
    selected: bool

class Investigation(BaseModel):
    id: str
    root_cause_category: str
    confidence: float
    affected_merchant_count: int
    status: str
    reasoning_chain: List[Hypothesis]
    proposed_actions: List[Dict]
    signals: Dict[str, Any]
    created_at: str
    updated_at: str

class ActionRequest(BaseModel):
    investigation_id: str
    action_type: str
    approved: bool

# API Endpoints

@app.get("/")
async def root():
    return {
        "message": "Self-Healing Support Agent API",
        "version": "1.0.0",
        "status": "healthy"
    }

@app.get("/api/stats")
async def get_stats():
    """Get dashboard statistics"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        
        # Active issues (investigations in progress)
        cursor.execute("SELECT COUNT(*) FROM investigations WHERE status = 'analyzing'")
        active_issues = cursor.fetchone()[0]
        
        # Pending actions
        cursor.execute("SELECT COUNT(*) FROM actions WHERE status = 'pending_approval'")
        pending_actions = cursor.fetchone()[0]
        
        # Auto-resolved today
        cursor.execute("""
            SELECT COUNT(*) FROM actions 
            WHERE status = 'completed' 
            AND approval_required = 0 
            AND date(executed_at) = date('now')
        """)
        auto_resolved = cursor.fetchone()[0]
        
        # Open tickets
        cursor.execute("SELECT COUNT(*) FROM tickets WHERE status = 'open'")
        open_tickets = cursor.fetchone()[0]
        
        conn.close()
        
        return {
            "active_issues": active_issues,
            "pending_actions": pending_actions,
            "auto_resolved_today": auto_resolved,
            "open_tickets": open_tickets,
            "agent_health": "healthy",
            "uptime": 98.5
        }
    except sqlite3.OperationalError as e:
        raise HTTPException(
            status_code=500, 
            detail=f"Database error: {str(e)}. Please run 'python Database/init_db.py' to initialize the database."
        )

@app.get("/api/signals")
async def get_signals():
    """Collect and aggregate signals from all sources"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        
        now = datetime.utcnow()
        window_start = now - timedelta(minutes=60)
        
        signals = {}
        
        # Ticket signals
        cursor.execute("""
            SELECT COUNT(*) as count, category, priority
            FROM tickets 
            WHERE created_at > ? AND status = 'open'
            GROUP BY category, priority
        """, (window_start.isoformat(),))
        
        ticket_data = cursor.fetchall()
        signals['tickets'] = {
            'total': sum(row['count'] for row in ticket_data),
            'by_category': {},
            'critical_count': sum(row['count'] for row in ticket_data if row['priority'] == 'critical')
        }
        
        for row in ticket_data:
            signals['tickets']['by_category'][row['category'] or 'other'] = row['count']
        
        # Get ticket spike detection
        cursor.execute("""
            SELECT COUNT(*) as count 
            FROM tickets 
            WHERE created_at > ? AND category = 'checkout'
        """, ((now - timedelta(minutes=30)).isoformat(),))
        
        recent_checkout_tickets = cursor.fetchone()['count']
        signals['tickets']['checkout_spike'] = recent_checkout_tickets > 5
        signals['tickets']['checkout_count_30min'] = recent_checkout_tickets
        
        # API error signals
        cursor.execute("""
            SELECT endpoint, COUNT(*) as count, AVG(status_code) as avg_status
            FROM api_logs
            WHERE timestamp > ? AND status_code >= 400
            GROUP BY endpoint
        """, (window_start.isoformat(),))
        
        api_errors = cursor.fetchall()
        signals['api_errors'] = {
            'total': sum(row['count'] for row in api_errors),
            'by_endpoint': {row['endpoint']: row['count'] for row in api_errors}
        }
        
        # Migration correlation
        cursor.execute("""
            SELECT m.merchant_id, m.migration_date, m.script_version, m.template_version
            FROM migrations m
            WHERE m.migration_date > ?
        """, ((now - timedelta(days=7)).isoformat(),))
        
        recent_migrations = cursor.fetchall()
        signals['recent_migrations'] = {
            'total': len(recent_migrations),
            'by_script_version': {}
        }
        
        for row in recent_migrations:
            version = row['script_version']
            signals['recent_migrations']['by_script_version'][version] = \
                signals['recent_migrations']['by_script_version'].get(version, 0) + 1
        
        # Webhook failures
        cursor.execute("""
            SELECT COUNT(*) as count, event_type
            FROM webhook_events
            WHERE timestamp > ? AND delivery_status = 'failed'
            GROUP BY event_type
        """, (window_start.isoformat(),))
        
        webhook_failures = cursor.fetchall()
        signals['webhook_failures'] = {
            'total': sum(row['count'] for row in webhook_failures),
            'by_type': {row['event_type']: row['count'] for row in webhook_failures}
        }
        
        conn.close()
        
        # Add generated random signals from data_generator (for demo/development)
        generated = generate_random_signals(count=5)
        generated_signals = []
        for i, sig in enumerate(generated):
            generated_signals.append({
                'id': f'gen-sig-{i + 1}',
                'type': SIGNAL_TYPE_MAP.get(sig.type, 'ticket'),
                'title': sig.message.split('.')[0] if '.' in sig.message else sig.message[:60],
                'description': sig.message,
                'severity': sig.severity.value if hasattr(sig.severity, 'value') else str(sig.severity),
                'timestamp': now.isoformat(),
                'merchant_id': sig.merchant_id,
                'merchant_name': sig.merchant_id,
                'metadata': sig.metadata,
            })
        signals['generated'] = generated_signals
        
        # Determine if investigation is required (based on DB signals only)
        requires_investigation = (
            signals['tickets']['checkout_spike'] or
            signals['api_errors']['total'] > 10 or
            signals['webhook_failures']['total'] > 5
        )
        
        return {
            'signals': signals,
            'requires_investigation': requires_investigation,
            'timestamp': now.isoformat()
        }
    except sqlite3.OperationalError as e:
        raise HTTPException(
            status_code=500,
            detail=f"Database error: {str(e)}. Please run 'python Database/init_db.py' to initialize the database."
        )

@app.post("/api/investigate")
async def create_investigation():
    """Create new investigation using LLM reasoning"""
    
    # Get current signals
    signals_response = await get_signals()
    signals = signals_response['signals']
    
    if not signals_response['requires_investigation']:
        return {"message": "No investigation required", "signals": signals}
    
    # Get detailed ticket data for LLM analysis
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT t.*, m.migration_date, m.script_version, m.template_version
        FROM tickets t
        LEFT JOIN merchants me ON t.merchant_id = me.id
        LEFT JOIN migrations m ON me.id = m.merchant_id
        WHERE t.status = 'open' AND t.category = 'checkout'
        ORDER BY t.created_at DESC
        LIMIT 15
    """)
    
    tickets = [dict(row) for row in cursor.fetchall()]
    
    # Use LLM to analyze and reason about root cause
    reasoning_chain = await analyze_with_llm(signals, tickets)
    
    # Create investigation record
    investigation_id = f"INV-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}"
    
    # Select best hypothesis
    best_hypothesis = max(reasoning_chain, key=lambda h: h['confidence'] * h['likelihood'])
    
    investigation = {
        'id': investigation_id,
        'root_cause_category': best_hypothesis['category'],
        'confidence': best_hypothesis['confidence'],
        'affected_merchant_count': len(set(t['merchant_id'] for t in tickets)),
        'status': 'analyzing',
        'reasoning_chain': reasoning_chain,
        'proposed_actions': generate_actions(best_hypothesis, tickets),
        'signals': signals,
        'created_at': datetime.utcnow().isoformat(),
        'updated_at': datetime.utcnow().isoformat()
    }
    
    # Save to database
    cursor.execute("""
        INSERT INTO investigations 
        (id, root_cause_category, confidence, affected_merchant_count, status, reasoning_chain, proposed_actions, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        investigation['id'],
        investigation['root_cause_category'],
        investigation['confidence'],
        investigation['affected_merchant_count'],
        investigation['status'],
        json.dumps(investigation['reasoning_chain']),
        json.dumps(investigation['proposed_actions']),
        investigation['created_at'],
        investigation['updated_at']
    ))
    
    # Create action records
    for action in investigation['proposed_actions']:
        if action.get('recommended', False):
            action_id = f"ACT-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}"
            cursor.execute("""
                INSERT INTO actions
                (id, investigation_id, action_type, description, risk_level, risk_score, status, approval_required, approval_level)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                action_id,
                investigation_id,
                action['type'],
                action['description'],
                action['risk_assessment']['risk_level'],
                action['risk_assessment']['risk_score'],
                'pending_approval' if action['approval_required'] else 'ready',
                1 if action['approval_required'] else 0,
                action.get('approval_level')
            ))
    
    conn.commit()
    conn.close()
    
    return investigation

async def analyze_with_llm(signals: Dict, tickets: List[Dict]) -> List[Dict]:
    """Use Gemini to analyze signals and generate reasoning chain"""
    
    # Prepare context for LLM
    context = f"""You are analyzing a pattern of support issues in an e-commerce platform migration.

SIGNALS DETECTED:
- Checkout tickets (last 30 min): {signals['tickets']['checkout_count_30min']}
- Total open tickets: {signals['tickets']['total']}
- Critical priority tickets: {signals['tickets']['critical_count']}
- Recent migrations (last 7 days): {signals['recent_migrations']['total']}
- Migration script versions: {json.dumps(signals['recent_migrations']['by_script_version'])}
- API errors: {signals['api_errors']['total']}

SAMPLE TICKETS:
{json.dumps(tickets[:5], indent=2)}

Analyze this data and generate 3 hypotheses about the root cause. For each hypothesis, provide:
1. Category (migration_config_error, platform_regression, documentation_gap, merchant_implementation_error, or infrastructure_issue)
2. Description
3. Likelihood (0.0 to 1.0)
4. Evidence for (list of supporting facts)
5. Evidence against (list of contradicting facts)
6. Confidence score (0-100)

Return your analysis as a JSON array of hypotheses, ordered by (confidence * likelihood) descending.
Return ONLY the JSON array, no additional text or markdown formatting.
"""
    
    try:
        # Configure Gemini API
        api_key = os.getenv("GOOGLE_API_KEY")
        if not api_key:
            print("GEMINI_API_KEY not set, using fallback reasoning")
            return generate_fallback_hypotheses(signals, tickets)
        
        genai.configure(api_key=api_key)
        
        # Initialize Gemini model
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # Generate response
        response = model.generate_content(context)
        response_text = response.text
        
        # Extract JSON from response (handle markdown code blocks)
        if "```json" in response_text:
            json_start = response_text.find("```json") + 7
            json_end = response_text.find("```", json_start)
            json_text = response_text[json_start:json_end].strip()
        elif "```" in response_text:
            json_start = response_text.find("```") + 3
            json_end = response_text.find("```", json_start)
            json_text = response_text[json_start:json_end].strip()
        else:
            json_text = response_text.strip()
        
        hypotheses = json.loads(json_text)
        
        # Mark the best hypothesis as selected
        if hypotheses:
            hypotheses[0]['selected'] = True
            for h in hypotheses[1:]:
                h['selected'] = False
        
        return hypotheses
        
    except Exception as e:
        print(f"LLM analysis error: {e}")
        # Fallback to rule-based analysis
        return generate_fallback_hypotheses(signals, tickets)

def generate_fallback_hypotheses(signals: Dict, tickets: List[Dict]) -> List[Dict]:
    """Fallback rule-based hypothesis generation if LLM fails"""
    
    hypotheses = []
    
    # Check for migration pattern
    migration_tickets = [t for t in tickets if t.get('migration_date')]
    if len(migration_tickets) >= 5:
        script_versions = [t['script_version'] for t in migration_tickets if t.get('script_version')]
        common_version = max(set(script_versions), key=script_versions.count) if script_versions else "unknown"
        
        hypotheses.append({
            'category': 'migration_config_error',
            'description': f'Migration script {common_version} missing configuration step',
            'likelihood': 0.75,
            'evidence_for': [
                f'{len(migration_tickets)} affected merchants recently migrated',
                f'All using script version {common_version}',
                'Checkout errors started after migration'
            ],
            'evidence_against': [],
            'confidence': 75.0,
            'selected': True
        })
    
    # Check for platform regression
    if signals['api_errors']['total'] > 20:
        hypotheses.append({
            'category': 'platform_regression',
            'description': 'Platform deployment introduced regression',
            'likelihood': 0.35,
            'evidence_for': [
                'Elevated API error rates',
                'Multiple merchants affected'
            ],
            'evidence_against': [
                'Errors localized to specific merchant segment'
            ],
            'confidence': 45.0,
            'selected': False
        })
    
    # Documentation gap
    hypotheses.append({
        'category': 'documentation_gap',
        'description': 'Missing documentation for headless setup',
        'likelihood': 0.60,
        'evidence_for': [
            'Repetitive questions in tickets',
            'All merchants using same template'
            ],
        'evidence_against': [
            'Would expect issues earlier if docs always incomplete'
        ],
        'confidence': 55.0,
        'selected': False
    })
    
    return sorted(hypotheses, key=lambda h: h['confidence'] * h['likelihood'], reverse=True)

def generate_actions(hypothesis: Dict, tickets: List[Dict]) -> List[Dict]:
    """Generate recommended actions based on hypothesis"""
    
    actions = []
    affected_merchants = list(set(t['merchant_id'] for t in tickets))
    
    if hypothesis['category'] == 'migration_config_error':
        # Primary action: Batch config update
        actions.append({
            'type': 'batch_config_update',
            'description': 'Apply missing cart token configuration to affected merchants',
            'recommended': True,
            'approval_required': True,
            'approval_level': 'engineering_lead',
            'target_merchants': affected_merchants,
            'steps': [
                'Apply cart token configuration to affected merchants',
                'Send personalized email explaining issue and resolution',
                'Update migration documentation',
                'Flag old migration script for deprecation'
            ],
            'expected_outcome': 'Checkout functionality restored within 15 minutes',
            'risk_assessment': {
                'risk_level': 'medium',
                'risk_score': 35.0,
                'revenue_impact': 'Positive ($18K/hr recovery)',
                'merchant_trust': 'Positive (proactive resolution)',
                'platform_stability': 'Low risk (config-only change)',
                'reversibility': '100% (rollback available)'
            }
        })
        
        # Alternative: Individual rollback
        actions.append({
            'type': 'migration_rollback',
            'description': 'Rollback migration for affected merchants',
            'recommended': False,
            'approval_required': True,
            'approval_level': 'product_manager',
            'target_merchants': affected_merchants,
            'risk_assessment': {
                'risk_level': 'medium',
                'risk_score': 45.0,
            }
        })
    
    elif hypothesis['category'] == 'platform_regression':
        actions.append({
            'type': 'emergency_hotfix',
            'description': 'Deploy emergency platform hotfix',
            'recommended': True,
            'approval_required': True,
            'approval_level': 'vp_engineering',
            'risk_assessment': {
                'risk_level': 'high',
                'risk_score': 70.0,
            }
        })
    
    else:
        # Default: Proactive communication
        actions.append({
            'type': 'proactive_outreach',
            'description': 'Send guidance to affected merchants',
            'recommended': True,
            'approval_required': False,
            'risk_assessment': {
                'risk_level': 'low',
                'risk_score': 10.0,
            }
        })
    
    return actions

@app.get("/api/investigations")
async def get_investigations():
    """Get all investigations"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT * FROM investigations 
        ORDER BY created_at DESC
        LIMIT 10
    """)
    
    investigations = []
    for row in cursor.fetchall():
        inv = dict(row)
        inv['reasoning_chain'] = json.loads(inv['reasoning_chain'])
        inv['proposed_actions'] = json.loads(inv['proposed_actions'])
        investigations.append(inv)
    
    conn.close()
    return investigations

@app.get("/api/investigations/{investigation_id}")
async def get_investigation(investigation_id: str):
    """Get specific investigation details"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT * FROM investigations WHERE id = ?
    """, (investigation_id,))
    
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Investigation not found")
    
    inv = dict(row)
    inv['reasoning_chain'] = json.loads(inv['reasoning_chain'])
    inv['proposed_actions'] = json.loads(inv['proposed_actions'])
    
    # Get associated actions
    cursor.execute("""
        SELECT * FROM actions WHERE investigation_id = ?
    """, (investigation_id,))
    
    inv['actions'] = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    return inv

@app.get("/api/actions")
async def get_actions(status: Optional[str] = None):
    """Get all actions, optionally filtered by status (e.g. pending_approval)"""
    conn = get_db()
    cursor = conn.cursor()
    
    if status:
        cursor.execute("""
            SELECT a.*, i.root_cause_category, i.affected_merchant_count
            FROM actions a
            JOIN investigations i ON a.investigation_id = i.id
            WHERE a.status = ?
            ORDER BY a.id DESC
            LIMIT 20
        """, (status,))
    else:
        cursor.execute("""
            SELECT a.*, i.root_cause_category, i.affected_merchant_count
            FROM actions a
            JOIN investigations i ON a.investigation_id = i.id
            ORDER BY a.id DESC
            LIMIT 20
        """)
    
    actions = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return actions

@app.post("/api/actions/approve")
async def approve_action(request: ActionRequest):
    """Approve and execute an action"""
    conn = get_db()
    cursor = conn.cursor()
    
    # Get action details
    cursor.execute("""
        SELECT * FROM actions WHERE investigation_id = ? AND action_type = ?
    """, (request.investigation_id, request.action_type))
    
    action = cursor.fetchone()
    if not action:
        raise HTTPException(status_code=404, detail="Action not found")
    
    if request.approved:
        # Simulate execution
        result = {
            'status': 'completed',
            'affected_merchants': 12,
            'execution_time': '00:08:34',
            'success_rate': 100.0,
            'details': 'Configuration applied successfully to all merchants'
        }
        
        cursor.execute("""
            UPDATE actions 
            SET status = 'completed', executed_at = ?, result = ?
            WHERE investigation_id = ? AND action_type = ?
        """, (
            datetime.utcnow().isoformat(),
            json.dumps(result),
            request.investigation_id,
            request.action_type
        ))
        
        # Update investigation status
        cursor.execute("""
            UPDATE investigations
            SET status = 'resolved', updated_at = ?
            WHERE id = ?
        """, (datetime.utcnow().isoformat(), request.investigation_id))
        
    else:
        cursor.execute("""
            UPDATE actions 
            SET status = 'rejected'
            WHERE investigation_id = ? AND action_type = ?
        """, (request.investigation_id, request.action_type))
    
    conn.commit()
    conn.close()
    
    return {"success": True, "approved": request.approved}

@app.get("/api/merchants/{merchant_id}")
async def get_merchant(merchant_id: str):
    """Get merchant details"""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM merchants WHERE id = ?", (merchant_id,))
    merchant = cursor.fetchone()
    
    if not merchant:
        raise HTTPException(status_code=404, detail="Merchant not found")
    
    conn.close()
    return dict(merchant)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)