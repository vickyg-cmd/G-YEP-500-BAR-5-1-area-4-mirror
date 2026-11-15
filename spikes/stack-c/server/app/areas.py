from fastapi import APIRouter, Request, status
from pydantic import BaseModel, ConfigDict, Field


class AreaRequest(BaseModel):
    """What a client sends. Unknown fields and wrong types are refused."""

    model_config = ConfigDict(extra="forbid", strict=True)

    everySeconds: int = Field(ge=1, description="Interval of the timer Action, in seconds")
    message: str = Field(min_length=1, description="Text written by the REAction")


class Area(AreaRequest):
    id: str


class ApiError(BaseModel):
    error: str
    details: list[str] = []


router = APIRouter()


def to_area(document: dict) -> Area:
    return Area(id=str(document["_id"]), everySeconds=document["everySeconds"], message=document["message"])


@router.post(
    "/areas",
    status_code=status.HTTP_201_CREATED,
    response_model=Area,
    responses={400: {"model": ApiError, "description": "Invalid body"}},
)
async def create_area(body: AreaRequest, request: Request) -> Area:
    document = body.model_dump()
    result = await request.app.state.areas.insert_one(document)
    return Area(id=str(result.inserted_id), **body.model_dump())


@router.get("/areas", response_model=list[Area])
async def list_areas(request: Request) -> list[Area]:
    return [to_area(d) async for d in request.app.state.areas.find().sort("_id", 1)]


