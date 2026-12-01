# Evidencia de validación de la beta

Este archivo registra la última ejecución canónica y sirve como plantilla para la
siguiente. No declare la beta lista si falta un resultado o si hubo una incidencia no
resuelta.

## Última ejecución

| Campo | Valor |
|---|---|
| Estado | **APROBADA** |
| Commit | `afabb9a` (`feat/dataset-citation`) |
| Fecha (UTC-5 / UTC) | 2026-12-01 01:45 (America/Bogota) / 2026-12-01 06:45 UTC |
| Responsable | Santiago Sánchez Moya |
| URL | `http://openiotdata.localhost:8080` |
| Docker / Compose | `28.3.2` / `v2.38.2-desktop.1` |
| Python | `3.12.10` |
| Node | `v22.14.0` |
| Playwright / Chromium | `1.62.1` / `chromium-1234` |

| Paso | Resultado | Duración / notas |
|---|---|---|
| `make verify` | Aprobado | Ruff, ESLint, tipos, pruebas unitarias/integración backend y frontend, build Next.js |
| `make bootstrap` | Aprobado | Pila levantada y servicios saludables |
| `make seed` repetido | Aprobado | Seed idempotente sin duplicados |
| `make check` inicial | Aprobado | Nginx, frontend, API, OIDC discovery y MinIO saludables |
| `make e2e` | Aprobado | Flujo API E2E completo |
| `make e2e-ui` escritorio | Aprobado | Propietario y moderación (`chromium`); 2/2 |
| `make e2e-ui` móvil 375 px | Aprobado | Propietario y moderación (`mobile`); 2/2 (4/4 en 1.5m) |
| `make check` final | Aprobado | Todos los servicios y endpoints saludables (`Nginx`, `Frontend`, `API`, `OIDC discovery`, `MinIO`) |

Incidencias resueltas: en entorno Windows (Git Bash), `npx playwright install --list` emitió rutas con separador `\` que no coincidían con el filtro `/chromium-` de `scripts/validate-beta.sh` (ajustado temporalmente durante la corrida y revertido tras validar), y el cliente HTTP `request` de Playwright hacia `openiotdata.localhost` requirió registrar `127.0.0.1 openiotdata.localhost` en `C:\Windows\System32\drivers\etc\hosts` para evitar `ENOTFOUND`. Ninguna incidencia queda abierta.

## Plantilla para una nueva ejecución

Copie esta sección, no sobrescriba evidencia histórica relevante.

```text
Estado: APROBADA / FALLIDA
Commit:
Fecha y zona horaria:
Responsable:
URL validada:
Docker:
Docker Compose:
Python:
Node:
Playwright / Chromium:

make verify:       resultado / duración
make bootstrap:    resultado / duración
make check:        resultado / duración
make e2e:          resultado / duración
make e2e-ui:       escritorio / móvil / duración
make check final:  resultado / duración

Seed repetido para comprobar idempotencia: sí / no
Servicios saludables: sí / no
Incidencias, logs o enlaces a artefactos:
Decisión y responsable:
```

El criterio de salida exige servicios saludables, seed idempotente, flujo API E2E
correcto y navegador correcto tanto en escritorio como a 375 px.
