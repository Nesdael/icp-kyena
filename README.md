# Internet con Propósito, versión K-YENA

Tablero del contrato 027-2026 para K-YENA. Lee una hoja de Google Sheets privada y muestra el control contractual, los inscritos por programa y la curva de 8 semanas.

- `backend`: Node, Express y TypeScript. Lee la hoja y entrega los datos por API.
- `frontend`: React, Vite y TypeScript.
- No usa base de datos: la fuente es la hoja.

## Usarlo

Necesitas Node 22.12 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin configurar Google muestra los datos base. Para leer la hoja, copia `backend/.env.example` como `backend/.env` y llena los datos.

## La hoja

Usa estas pestañas: `Parametros`, `Inscripcion_Por_Ruta`, `Clausula_3_Entregables`, `Clausula_4_SLAs`, `Clausula_4_Gobernanza`, `Barreras_Entrada` y `Curva_Semanal`. No cambies sus nombres ni los encabezados.

Los cambios se ven en unos 20 segundos.

## API

| Método | Ruta | Qué hace |
| --- | --- | --- |
| POST | `/api/entrar` | Inicia sesión con la contraseña del equipo |
| POST | `/api/salir` | Cierra la sesión |
| GET | `/api/tablero` | Entrega los datos del tablero |

## Publicarlo

`render.yaml` tiene la configuración de Render. La contraseña (`CLAVE`) la genera Render y se ve en Environment. Ahí mismo se agregan `GOOGLE_SHEET_ID` y `GOOGLE_CREDENCIALES`.
