import asyncio
import contextlib
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.openapi.utils import get_openapi
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo import AsyncMongoClient

from .areas import router as areas_router
from .hook import run_timer_hook

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s", datefmt="%H:%M:%S")


def create_app(mongo_url: str, db_name: str, web_client_address: str, start_hook: bool = True) -> FastAPI:
    @contextlib.asynccontextmanager
    async def lifespan(app: FastAPI):
        client = AsyncMongoClient(mongo_url, serverSelectionTimeoutMS=2000)
        app.state.areas = client[db_name]["areas"]
        hook = asyncio.create_task(run_timer_hook(app.state.areas)) if start_hook else None
        yield
        if hook:
            hook.cancel()
        await client.close()

    app = FastAPI(title="AREA spike, stack C", version="0.1.0", lifespan=lifespan)
    app.add_middleware(CORSMiddleware, allow_origins=[web_client_address], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_: Request, error: RequestValidationError) -> JSONResponse:
        details = sorted(
            f"{'.'.join(str(p) for p in e['loc'][1:]) or 'body'}: {e['msg']}" for e in error.errors()
        )
        return JSONResponse(status_code=400, content={"error": "invalid request", "details": details})

    @app.get("/ping")
    async def ping() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(areas_router)

    def api_description() -> dict:
        """FastAPI documents a 422 on every route with a body, but invalid_request
        above answers 400. Remove the 422 so the description says what the server does."""
        if app.openapi_schema is None:
            schema = get_openapi(title=app.title, version=app.version, routes=app.routes)
            for operations in schema["paths"].values():
                for operation in operations.values():
                    operation["responses"].pop("422", None)
            for unused in ("HTTPValidationError", "ValidationError"):
                schema.get("components", {}).get("schemas", {}).pop(unused, None)
            app.openapi_schema = schema
        return app.openapi_schema

    app.openapi = api_description
    return app
