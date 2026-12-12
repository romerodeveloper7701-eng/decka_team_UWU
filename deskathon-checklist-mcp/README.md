# Deskathon Checklist MCP panel

Panel comunitario para Deska con una lista de hasta 100 tareas. La persona puede agregar, completar y quitar tareas desde la interfaz; los agentes pueden agregarlas, cambiar su estado, quitarlas y leer la lista mediante el MCP del panel.

## Archivos

- `panel.json`: manifiesto, permisos y esquemas de las acciones MCP.
- `index.html`, `styles.css`, `app.js`: interfaz y lógica del panel.
- `icon.svg`: icono local del paquete.

No usa servidor, dependencias, red ni servicios externos. Los datos viven en `deska.storage` y se comparten con las copias del panel en el mismo equipo.

## Cargar en Deska

En Deska, abre la Biblioteca de paneles, entra en **Build a panel** y selecciona **Load a folder**. Elige esta carpeta. La app comprobará el manifiesto y mostrará la opción para permitir el MCP del panel.

Acciones disponibles:

- `add_item`: agrega una tarea pendiente.
- `set_item_done`: marca una tarea como pendiente o terminada por su id.
- `remove_item`: quita una tarea por su id.
- `read_items`: devuelve los ids, textos y estados de todas las tareas.

El autor del manifiesto está como `Deskathon`; cámbialo si quieres publicar el panel desde otra cuenta.
