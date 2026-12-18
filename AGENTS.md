# AGENTS.md

## descripcion

Aplicacion web sencilla para control de gastos personales.
Consta de un API RESTful en Python con FastAPI y SQLite
y una pagina web moderna en HTML, CSS y JavaScript.

## inicializacion

- mise use python@3.14
- mise use sqlite@latest
- mise exec -- pip install fastapi uvicorn

## estilo

- Usar context7 para consultar informacion y mejores practicas de FastAPI y SQLite
- Usar el MCP de sqlite para revisar y validar la base de datos (`api/gastos.db`)
- El API estara en el directorio `api/` con CRUD de movimientos y un resumen de saldo
- Cada movimiento tendra: tipo (`ingreso` o `gasto`), categoria, descripcion, monto y fecha
- La pagina web estara en el directorio raiz con HTML, CSS y JS separados
- Mantener el proyecto simple y facil de usar

## diseno

- Estetica moderna, minimalista y limpia como una app financiera personal, sin frameworks CSS externos
- Paleta de colores a juego: fondo neutro suave, tarjetas blancas con bordes sutiles, sombras ligeras y esquinas redondeadas
- Colores semanticos claros: verde para ingresos, rojo suave para gastos y un color acento sobrio para botones principales
- Tipografia limpia y legible, buena jerarquia visual, espaciado generoso y numeros tabulares para alinear montos
- Tarjetas de resumen destacadas en la parte superior (saldo actual, ingresos y gastos) e insignias (badges) para tipo y categoria
- Interacciones suaves (estados hover/focus, confirmacion al eliminar y mensajes claros de estado vacio o error)
- Diseno responsivo que se vea bien en escritorio y movil, cuidando contraste y accesibilidad

## git y github

- Mantener un archivo `.gitignore` para excluir la base de datos local (`api/gastos.db`), entornos virtuales (`.venv/`), cache de Python (`__pycache__/`, `*.pyc`), archivos `.env` y temporales del sistema
- Mantener un `README.md` en la raiz con descripcion, requisitos e instrucciones de instalacion y ejecucion local
- Escribir mensajes de commit claros, breves y descriptivos (por ejemplo: `feat:`, `fix:`, `docs:`, `style:`)
- Trabajar nuevas funcionalidades o cambios grandes en ramas separadas (`feat/...`, `fix/...`) y mantener `main` siempre estable
- Revisar `git status` y `git diff` antes de confirmar cambios para no subir archivos innecesarios ni datos sensibles
- Respetar `.gitattributes` para mantener consistencia en saltos de linea al trabajar con GitHub Desktop

## limites

- Nunca: instalar librerias extra
- Nunca: subir credenciales, archivos `.env` ni la base de datos local (`api/gastos.db`) al repositorio
- Preguntar siempre: antes de borrar registros de la base de datos
- Preguntar siempre: antes de hacer `push`, `force-push`, borrar ramas o reescribir el historial de git
- Siempre: usar context7 para informacion de librerias y el MCP de sqlite para verificar la base de datos
