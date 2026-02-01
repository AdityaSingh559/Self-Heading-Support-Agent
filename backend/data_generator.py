"""
Data generator for random signals used by the Support Agent.
"""
import random
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List


class SignalType(str, Enum):
    SUPPORT_TICKET = "support_ticket"
    API_FAILURE = "api_failure"
    MIGRATION_ERROR = "migration_error"
    CONFIG_MISMATCH = "config_mismatch"
    PERFORMANCE_DEGRADATION = "performance_degradation"


class SeverityLevel(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


@dataclass
class Signal:
    type: SignalType
    severity: SeverityLevel
    message: str
    merchant_id: str
    metadata: Dict[str, Any] = field(default_factory=dict)


def generate_random_signal() -> Signal:
    """Generate a single random signal"""
    signal_templates = [
        {
            "type": SignalType.SUPPORT_TICKET,
            "severity": SeverityLevel.HIGH,
            "message": "Merchant reports checkout failing after migration",
            "metadata": {"error_code": "CHECKOUT_FAILED", "attempts": 3},
        },
        {
            "type": SignalType.API_FAILURE,
            "severity": SeverityLevel.CRITICAL,
            "message": "Storefront API rate limit exceeded",
            "metadata": {"endpoint": "/api/products", "rate_limit": 1000},
        },
        {
            "type": SignalType.MIGRATION_ERROR,
            "severity": SeverityLevel.MEDIUM,
            "message": "Product sync incomplete for merchant catalog",
            "metadata": {"stage": "product_migration", "progress": 67},
        },
        {
            "type": SignalType.CONFIG_MISMATCH,
            "severity": SeverityLevel.HIGH,
            "message": "API credentials misconfigured in headless setup",
            "metadata": {"config_key": "storefront_api_token", "issue": "invalid_scope"},
        },
        {
            "type": SignalType.PERFORMANCE_DEGRADATION,
            "severity": SeverityLevel.MEDIUM,
            "message": "Cart load time increased by 300% post-migration",
            "metadata": {"avg_load_time": "4.2s", "baseline": "1.1s"},
        },
    ]

    template = random.choice(signal_templates)
    return Signal(
        type=template["type"],
        severity=template["severity"],
        message=template["message"],
        merchant_id=f"MERCH_{random.randint(100, 999)}",
        metadata=template["metadata"],
    )


def generate_random_signals(count: int = 5) -> List[Signal]:
    """Generate multiple random signals"""
    return [generate_random_signal() for _ in range(count)]
