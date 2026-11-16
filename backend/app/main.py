from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.routes import router
from .db.migrate import migrate


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Additive bootstrap: a freshly started Compose stack must expose the same
    # analytics tables the API queries. Existing fact data is never recreated.
    migrate()
    yield


app = FastAPI(title="65 Branch Analytics API", version="0.1.0", lifespan=lifespan)
# Vite may select another local port; keep this limited to loopback development.
app.add_middleware(CORSMiddleware, allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$", allow_methods=["GET"], allow_headers=["*"])
app.include_router(router)

@app.get("/health")
def health(): return {"status":"ok"}
