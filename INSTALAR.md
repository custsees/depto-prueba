# Instalar el departamento de prueba

Guía para ChatGPT. La persona que instala no programa: háblale en su idioma, con frases cortas y sin pedirle comandos.

El código ya está terminado. **Cópialo tal como está. No lo escribas de nuevo, no lo rediseñes y no agregues paquetes.** Ya es compatible con Sites y con MCP 2026-07-28: no cambies código por precaución. Si un error real te obliga a cambiar algo, haz solo ese cambio y anota el error en el informe.

## Parte 1. Crear el sitio

1. Di en una frase qué vas a hacer: crear un sitio privado de prueba con datos inventados.
2. Copia este repositorio completo en un proyecto nuevo. Si no puedes leerlo desde GitHub, detente y pide a la persona que descargue el ZIP (botón **Code**, luego **Download ZIP**) y te lo adjunte.
3. Comprueba el código con `npm test`. Deben pasar 9 pruebas. No hace falta instalar paquetes.
4. Construye con `npm run build`. El resultado queda en `dist/`.
5. Usa Sites para crear un **sitio nuevo**. No uses ni cambies ningún otro sitio de la persona. Si un intento anterior de esta guía dejó un sitio "Departamento de prueba" sin publicar, pregunta si quiere continuar en ese. `.openai/hosting.json` pide una base de datos con el nombre `DB`; las tablas están en `drizzle/`.
6. Deja el acceso **solo para la persona dueña**.
7. Publica y abre la dirección. Pide a la persona que toque **Cargar ejemplos**. Deben aparecer tres facturas.

## Parte 2. Conectar el agente

Empieza solo cuando la Parte 1 funcione.

1. El sitio ya responde como servidor MCP en `/mcp`, con dos herramientas: `ver_pendientes` y `guardar_borrador`. `.openai/hosting.json` ya lo declara. Si Sites todavía no creó el plugin, complétalo según sus instrucciones actuales y publica otra vez.
2. Muestra la tarjeta del plugin y pide a la persona que toque **Install**. Si Sites responde que ya está instalado, díselo y sigue.
3. Pide a la persona que abra un chat nuevo, escriba `@`, elija **Departamento de prueba** y envíe: *Prepara un recordatorio amable para la factura F-001 y guárdalo como borrador.*
4. Pide a la persona que no escriba nada a mano en la página, solo que la actualice. La factura F-001 debe mostrar **Necesita tu decisión** con el texto que escribió ChatGPT. Solo la persona puede aprobar.

## Si algo falla

**`Could not resolve host`:** este chat no tiene conexión con el servidor de Sites. Repetir no ayuda. Si estás en la aplicación de escritorio, di a la persona que pegue la misma línea en un chat nuevo de https://chatgpt.com, en su navegador.

Con cualquier otro error, detente después de dos intentos iguales. No borres nada, no hagas público el sitio y no inventes que funcionó. Copia el mensaje exacto en el informe.

## Informe final

Termina con esta lista, completa:

- Parte 1: funcionó o no, y la dirección del sitio
- Parte 2: funcionó o no
- Minutos que tomó
- Qué tuvo que hacer la persona a mano
- Qué archivos cambiaste y por qué
- Cuántas veces publicaste y cuántas fallaron
- Mensajes de error exactos
