# Control de Gastos Personales

Aplicación web sencilla y minimalista para llevar el control de ingresos y gastos personales. Combina un API RESTful en Python con **FastAPI** y **SQLite** junto con una interfaz web limpia en **HTML, CSS y JavaScript** sin frameworks externos.

## Características

- **Resumen financiero**: tarjetas superiores con saldo actual, ingresos totales y gastos totales usando números tabulares.
- **Gestión completa (CRUD)**: crear, listar, editar y eliminar movimientos con confirmación previa.
- **Filtros rápidos**: búsqueda por descripción o categoría, filtro por tipo (`ingreso` / `gasto`) y por categoría.
- **Diseño responsivo**: adaptable a escritorio y móvil con enfoque en contraste y accesibilidad.

## Estructura del proyecto

```text
.
├── api/
│   ├── __init__.py
│   ├── database.py   # Conexion, esquema y consultas SQLite (api/gastos.db)
│   └── main.py       # Endpoints FastAPI y archivos estaticos
├── index.html        # Estructura principal de la aplicacion
├── styles.css        # Estilos minimalistas sin frameworks CSS
├── app.js            # Logica de cliente y consumo del API
├── AGENTS.md         # Lineamientos y reglas del proyecto
├── .gitattributes    # Normalizacion de saltos de linea
└── .gitignore        # Exclusiones para GitHub (incluye api/gastos.db)
```

## Requisitos

- Python 3.14
- SQLite
- FastAPI y Uvicorn (`fastapi`, `uvicorn`)

## Instalación

Usando `mise` (recomendado):

```bash
mise use python@3.14
mise use sqlite@latest
mise exec -- pip install fastapi uvicorn
```

Si ya cuentas con Python 3.14 instalado en tu sistema:

```bash
pip install fastapi uvicorn
```

## Ejecución local

Desde la raíz del proyecto, inicia el servidor con Uvicorn:

```bash
uvicorn api.main:app --reload
```

Luego abre en tu navegador:

- **Aplicación web**: http://127.0.0.1:8000
- **Documentación interactiva (Swagger)**: http://127.0.0.1:8000/docs

La base de datos `api/gastos.db` se crea automáticamente al arrancar el servidor y está excluida de Git mediante `.gitignore`.

## Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/resumen` | Devuelve saldo actual, total de ingresos, total de gastos y conteo |
| `GET` | `/api/movimientos` | Lista movimientos (filtros opcionales: `tipo`, `categoria`, `buscar`) |
| `GET` | `/api/movimientos/{id}` | Obtiene un movimiento por su ID |
| `POST` | `/api/movimientos` | Crea un nuevo movimiento (`ingreso` o `gasto`) |
| `PUT` | `/api/movimientos/{id}` | Actualiza un movimiento existente |
| `DELETE` | `/api/movimientos/{id}` | Elimina un movimiento por su ID |
