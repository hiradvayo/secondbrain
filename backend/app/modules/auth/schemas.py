from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Email = Annotated[EmailStr, AfterValidator(str.lower)]
NewPassword = Annotated[str, Field(min_length=10, max_length=128)]
Password = Annotated[str, Field(min_length=1, max_length=128)]
DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class RegisterIn(BaseModel):
    invite: str = Field(min_length=1, max_length=200)
    email: Email
    password: NewPassword
    display_name: DisplayName


class LoginIn(BaseModel):
    email: Email
    password: Password


class ProfileIn(BaseModel):
    display_name: DisplayName


class PasswordIn(BaseModel):
    current_password: Password
    new_password: NewPassword


class DeleteAccountIn(BaseModel):
    password: Password


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    display_name: str
    is_admin: bool
    created_at: datetime


class SessionOut(BaseModel):
    id: UUID
    user_agent: str
    created_at: datetime
    last_seen_at: datetime
    current: bool
