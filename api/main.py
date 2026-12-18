"""API RESTful con FastAPI para control de gastos personales."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import date
from math import isfinite
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, field_validator

from api import database

ROOT_DIR = Path(__file__).resolve().parent.parent


class MovimientoPayload(BaseModel):
    """Datos requeridos para crear o actualizar un movimiento."""

    tipo: Literal["ingreso", "gasto"]
    categoria: str = Field(..., min_length=1, max_length=60)
    descripcion: str = Field(..., min_length=1, max_length=200)
    monto: float = Field(..., gt=0)
    fecha: date

    @field_validator("categoria", "descripcion")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("El campo no puede estar vacio.")
        return cleaned

    @field_validator("monto")
    @classmethod
    def validate_monto(cls, value: float) -> float:
        if not isfinite(value):
            raise ValueError("El monto debe ser un numero valido.")
        rounded = round(float(value), 2)
        if rounded <= 0:
            raise ValueError("El monto debe ser mayor a 0.")
        return rounded


class MovimientoResponse(BaseModel):
    """Representacion publica de un movimiento."""

    id: int
    tipo: Literal["ingreso", "gasto"]
    categoria: str
    descripcion: str
    monto: float
    fecha: str
    creado_en: str


class ResumenResponse(BaseModel):
    """Resumen financiero general."""

    saldo_actual: float
    total_ingresos: float
    total_gastos: float
    total_movimientos: int


@asynccontextmanager
async def lifespan(_app: FastAPI):
    database.init_db()
    yield


app = FastAPI(
    title="Control de Gastos Personales",
    description="API RESTful sencilla con FastAPI y SQLite para gestionar ingresos y gastos.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/resumen", response_model=ResumenResponse, tags=["Resumen"])
def obtener_resumen() -> dict:
    """Devuelve el saldo actual, total de ingresos, total de gastos y conteo."""
    return database.get_resumen()


@app.get("/api/movimientos", response_model=list[MovimientoResponse], tags=["Movimientos"])
def listar_movimientos(
    tipo: Literal["ingreso", "gasto"] | None = Query(default=None),
    categoria: str | None = Query(default=None),
    buscar: str | None = Query(default=None),
) -> list[dict]:
    """Lista todos los movimientos con filtros opcionales."""
    return database.list_movimientos(tipo=tipo, categoria=categoria, buscar=buscar)


@app.get("/api/movimientos/{movimiento_id}", response_model=MovimientoResponse, tags=["Movimientos"])
def obtener_movimiento(movimiento_id: int) -> dict:
    """Obtiene el detalle de un movimiento especifico."""
    movimiento = database.get_movimiento(movimiento_id)
    if not movimiento:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Movimiento no encontrado.",
        )
    return movimiento


@app.post(
    "/api/movimientos",
    response_model=MovimientoResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Movimientos"],
)
def crear_movimiento(payload: MovimientoPayload) -> dict:
    """Crea un nuevo ingreso o gasto."""
    return database.create_movimiento(
        tipo=payload.tipo,
        categoria=payload.categoria,
        descripcion=payload.descripcion,
        monto=payload.monto,
        fecha=payload.fecha.isoformat(),
    )


@app.put("/api/movimientos/{movimiento_id}", response_model=MovimientoResponse, tags=["Movimientos"])
def actualizar_movimiento(movimiento_id: int, payload: MovimientoPayload) -> dict:
    """Actualiza un movimiento existente."""
    actualizado = database.update_movimiento(
        movimiento_id=movimiento_id,
        tipo=payload.tipo,
        categoria=payload.categoria,
        descripcion=payload.descripcion,
        monto=payload.monto,
        fecha=payload.fecha.isoformat(),
    )
    if not actualizado:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Movimiento no encontrado.",
        )
    return actualizado


@app.delete("/api/movimientos/{movimiento_id}", tags=["Movimientos"])
def eliminar_movimiento(movimiento_id: int) -> dict:
    """Elimina un movimiento por su ID."""
    eliminado = database.delete_movimiento(movimiento_id)
    if not eliminado:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Movimiento no encontrado.",
        )
    return {"eliminado": True, "id": movimiento_id}


@app.get("/", include_in_schema=False)
def serve_index() -> FileResponse:
    return FileResponse(ROOT_DIR / "index.html")


@app.get("/styles.css", include_in_schema=False)
def serve_styles() -> FileResponse:
    return FileResponse(ROOT_DIR / "styles.css", media_type="text/css")


@app.get("/app.js", include_in_schema=False)
def serve_script() -> FileResponse:
    return FileResponse(ROOT_DIR / "app.js", media_type="application/javascript")
