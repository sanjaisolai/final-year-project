import json
from dataclasses import dataclass
from typing import Any, Dict, List


@dataclass
class UserRecord:
    id: int
    name: str
    email: str
    aadhaar: str
    wallet_address: str
    password: str
    blockchain_ids: List[str]

    @staticmethod
    def parse_blockchain_ids(raw_value: Any) -> List[str]:
        if raw_value is None or raw_value == "":
            return []

        if isinstance(raw_value, list):
            return [str(item) for item in raw_value]

        if isinstance(raw_value, str):
            try:
                parsed = json.loads(raw_value)
                if isinstance(parsed, list):
                    return [str(item) for item in parsed]
                return []
            except (json.JSONDecodeError, TypeError, ValueError):
                return []

        return []

    @classmethod
    def from_db_row(cls, row: Dict[str, Any]) -> "UserRecord":
        return cls(
            id=row["id"],
            name=row["name"],
            email=row["email"],
            aadhaar=row["aadhaar"],
            wallet_address=row.get("wallet_address") or "",
            password=row["password"],
            blockchain_ids=cls.parse_blockchain_ids(row.get("blockchain_ids")),
        )
