from datetime import datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field, StringConstraints, model_validator

from app.modules.tags.schemas import TagName, TagRef

# Files are created by uploading, which arrives in phase 5.
ItemType = Literal["note", "link", "article", "idea", "quote", "resource"]
AnyItemType = ItemType | Literal["file"]


def _web_address(value: str) -> str:
    """Only http and https: a "javascript:" address would run code when clicked."""
    if not value:
        return value
    parts = urlsplit(value)
    if parts.scheme not in ("http", "https") or not parts.netloc or any(c.isspace() for c in value):
        raise ValueError("Enter a web address that starts with http:// or https://")
    return value


Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
Content = Annotated[str, Field(max_length=500_000)]
Url = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=2000), AfterValidator(_web_address)
]
Author = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]


def _unique(names: list[str]) -> list[str]:
    """Drops repeats that differ only in case, keeping the first spelling."""
    first: dict[str, str] = {}
    for name in names:
        first.setdefault(name.lower(), name)
    return list(first.values())


Tags = Annotated[list[TagName], Field(max_length=20), AfterValidator(_unique)]


class ItemIn(BaseModel):
    type: ItemType
    title: Title
    description: Description = ""
    content: Content = ""
    source_url: Url = ""
    source_author: Author = ""
    is_favorite: bool = False
    tags: Tags = []


class ItemPatch(BaseModel):
    """Only the fields that are sent change."""

    type: ItemType | None = None
    title: Title | None = None
    description: Description | None = None
    content: Content | None = None
    source_url: Url | None = None
    source_author: Author | None = None
    is_favorite: bool | None = None
    tags: Tags | None = None

    @model_validator(mode="after")
    def no_nulls(self) -> ItemPatch:
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Send an empty value, not null, to clear a field.")
        return self


class ItemSummary(BaseModel):
    id: UUID
    type: AnyItemType
    title: str
    excerpt: str
    source_url: str
    is_favorite: bool
    tags: list[TagRef]
    created_at: datetime
    updated_at: datetime


class ItemOut(ItemSummary):
    description: str
    content: str
    source_author: str


class ItemPage(BaseModel):
    items: list[ItemSummary]
    next_cursor: str | None
