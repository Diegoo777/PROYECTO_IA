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

## limites

- Nunca: instalar librerias extra
- Preguntar siempre: antes de borrar registros de la base de datos
- Siempre: usar context7 para informacion de librerias y el MCP de sqlite para verificar la base de datos
