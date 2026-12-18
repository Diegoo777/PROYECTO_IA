"""Capa de acceso a datos con SQLite para el control de gastos personales."""

from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

API_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = API_DIR / "gastos.db"


def get_db_path() -> Path:
    """Devuelve la ruta de la base de datos SQLite."""
    override = os.environ.get("GASTOS_DB_PATH")
    return Path(override) if override else DEFAULT_DB_PATH


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Abre una conexion SQLite configurada con filas tipo diccionario."""
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Inicializa el esquema de la base de datos si aun no existe."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS movimientos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo TEXT NOT NULL CHECK (tipo IN ('ingreso', 'gasto')),
                categoria TEXT NOT NULL,
                descripcion TEXT NOT NULL,
                monto REAL NOT NULL CHECK (monto > 0),
                fecha TEXT NOT NULL,
                creado_en TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_movimientos_fecha
            ON movimientos (fecha DESC, id DESC);
            """
        )


def list_movimientos(
    tipo: str | None = None,
    categoria: str | None = None,
    buscar: str | None = None,
) -> list[dict[str, Any]]:
    """Lista movimientos ordenados del mas reciente al mas antiguo."""
    clauses: list[str] = []
    params: list[Any] = []

    if tipo:
        clauses.append("tipo = ?")
        params.append(tipo)

    if categoria:
        clauses.append("LOWER(categoria) = LOWER(?)")
        params.append(categoria.strip())

    if buscar:
        clauses.append("(LOWER(descripcion) LIKE LOWER(?) OR LOWER(categoria) LIKE LOWER(?))")
        pattern = f"%{buscar.strip()}%"
        params.extend([pattern, pattern])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT id, tipo, categoria, descripcion, monto, fecha, creado_en
        FROM movimientos
        {where_sql}
        ORDER BY fecha DESC, id DESC
    """
    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(row) for row in rows]


def get_movimiento(movimiento_id: int) -> dict[str, Any] | None:
    """Obtiene un movimiento por su identificador."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, tipo, categoria, descripcion, monto, fecha, creado_en
            FROM movimientos
            WHERE id = ?
            """,
            (movimiento_id,),
        ).fetchone()
    return dict(row) if row else None


def create_movimiento(
    tipo: str,
    categoria: str,
    descripcion: str,
    monto: float,
    fecha: str,
) -> dict[str, Any]:
    """Inserta un nuevo movimiento y devuelve el registro creado."""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO movimientos (tipo, categoria, descripcion, monto, fecha)
            VALUES (?, ?, ?, ?, ?)
            """,
            (tipo, categoria, descripcion, monto, fecha),
        )
        new_id = cursor.lastrowid
        row = conn.execute(
            """
            SELECT id, tipo, categoria, descripcion, monto, fecha, creado_en
            FROM movimientos
            WHERE id = ?
            """,
            (new_id,),
        ).fetchone()
    return dict(row)


def update_movimiento(
    movimiento_id: int,
    tipo: str,
    categoria: str,
    descripcion: str,
    monto: float,
    fecha: str,
) -> dict[str, Any] | None:
    """Actualiza un movimiento existente y devuelve el registro actualizado."""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            UPDATE movimientos
            SET tipo = ?, categoria = ?, descripcion = ?, monto = ?, fecha = ?
            WHERE id = ?
            """,
            (tipo, categoria, descripcion, monto, fecha, movimiento_id),
        )
        if cursor.rowcount == 0:
            return None
        row = conn.execute(
            """
            SELECT id, tipo, categoria, descripcion, monto, fecha, creado_en
            FROM movimientos
            WHERE id = ?
            """,
            (movimiento_id,),
        ).fetchone()
    return dict(row) if row else None


def delete_movimiento(movimiento_id: int) -> bool:
    """Elimina un movimiento por su identificador."""
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM movimientos WHERE id = ?",
            (movimiento_id,),
        )
    return cursor.rowcount > 0


def get_resumen() -> dict[str, Any]:
    """Calcula el resumen de saldo actual, ingresos y gastos."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT
                COALESCE(SUM(CASE WHEN tipo = 'ingreso' THEN monto ELSE 0 END), 0.0) AS total_ingresos,
                COALESCE(SUM(CASE WHEN tipo = 'gasto' THEN monto ELSE 0 END), 0.0) AS total_gastos,
                COUNT(*) AS total_movimientos
            FROM movimientos
            """
        ).fetchone()

    total_ingresos = round(float(row["total_ingresos"]), 2)
    total_gastos = round(float(row["total_gastos"]), 2)
    saldo_actual = round(total_ingresos - total_gastos, 2)

    return {
        "saldo_actual": saldo_actual,
        "total_ingresos": total_ingresos,
        "total_gastos": total_gastos,
        "total_movimientos": int(row["total_movimientos"]),
    }
