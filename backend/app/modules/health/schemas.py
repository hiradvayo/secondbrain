from typing import Literal

from pydantic import BaseModel

CheckStatus = Literal["ok", "unavailable"]


class Liveness(BaseModel):
    status: Literal["ok"] = "ok"


class Readiness(BaseModel):
    status: CheckStatus
    database: CheckStatus
    queue: CheckStatus
    # The AI model is optional: the library keeps working without it.
    ai: CheckStatus
