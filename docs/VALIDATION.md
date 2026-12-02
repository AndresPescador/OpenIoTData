# Evidencia de validación de la beta

Este archivo registra la última ejecución canónica y sirve como plantilla para la
siguiente. No declare la beta lista si falta un resultado o si hubo una incidencia no
resuelta.

## Última ejecución

| Campo | Valor |
|---|---|
| Estado | **APROBADA** |
| Commit | `ecd5afe` (`feat/license-guide`: guía pública de licencias) + cambio sin confirmar del filtro de Chromium de `scripts/validate-beta.sh` (acepta `/` y `\`) |
| Fecha (UTC-5 / UTC) | 2026-12-01 19:55 (America/Bogota) / 2026-12-02 00:55 UTC; duración total 8 min 50 s |
| Responsable | Santiago Sánchez Moya |
| URL | `http://openiotdata.localhost:8080` |
| Docker / Compose | `28.3.2` / `v2.38.2-desktop.1` |
| Python | `3.12.10` |
| Node | `v22.14.0` |
| Playwright / Chromium | `1.62.1` / `chromium-1234` |

Invocación en este equipo: `make validate-beta MAKE=make BACKEND_PYTHON="$PWD/backend/.venv/Scripts/python.exe"`.
Primera corrida en Windows con el script de la puerta sin ajustes locales: la
comprobación de Chromium detecta `C:\Users\...\ms-playwright\chromium-1234`.

| Paso | Resultado | Duración / notas |
|---|---|---|
| `make verify` | Aprobado | Ruff sin hallazgos; 36 pytest (cobertura 83,78 %, 1 min 5 s); ESLint 0 avisos; tsc; 46 vitest en 10 archivos (incluye la guía `/licencias`); `next build` (18 páginas) |
| `make bootstrap` | Aprobado | Imágenes reconstruidas; `api`, `frontend` y `worker` recreados; servicios saludables |
| `make seed` repetido | Aprobado | Seed idempotente: las 7 fichas ilustrativas y sus versiones quedan «omitida», sin duplicados |
| `make check` inicial | Aprobado | Nginx, frontend, API, OIDC discovery, MinIO y Tema de login `OK` |
| `make e2e` | Aprobado | 9/9: OIDC → borrador → CSV → ClamAV → Parquet → publicación → consulta/mapa/descarga → token → batch idempotente → archivado |
| `make e2e-ui` escritorio | Aprobado | Registro, publicación, descubrimiento y moderación (`chromium`); 2/2 |
| `make e2e-ui` móvil 375 px | Aprobado | Mismo recorrido (`mobile`); 2/2 (4/4 en 1.9 m) |
| `make check` final | Aprobado | Todos los servicios y endpoints saludables |

Incidencias: un intento previo, en la misma sesión, falló en `make e2e` (paso 2/9,
`POST /api/v1/datasets` → 502). `make bootstrap` recreó `api` y `frontend`, que
intercambiaron sus IP en la red de Compose, y `nginx`, que no se recreó, siguió usando
las IP resueltas al arrancar (`connect() failed (111: Connection refused)` hacia la IP
anterior de la API). `make check` no lo detectó porque consulta la API directamente en
`127.0.0.1:8000`. Se resolvió con `docker compose restart nginx` y se repitió la puerta
completa, que es la ejecución registrada aquí. Queda pendiente evitar que se repita
(directiva `resolver` en nginx o reinicio de nginx al final de `bootstrap`).

## Ejecuciones anteriores

### 2026-12-01 07:30 UTC — `feat/keycloak-theme`

| Campo | Valor |
|---|---|
| Estado | **APROBADA** |
| Commit | `5922669` + cambios sin confirmar de `feat/keycloak-theme` (tema de login `openiotdata`) |
| Fecha (UTC-5 / UTC) | 2026-12-01 02:30 (America/Bogota) / 2026-12-01 07:30 UTC; duración total 11 min 4 s |
| Responsable | Santiago Sánchez Moya |
| URL | `http://openiotdata.localhost:8080` |
| Docker / Compose | `28.3.2` / `v2.38.2-desktop.1` |
| Python | `3.12.10` |
| Node | `v22.14.0` |
| Playwright / Chromium | `1.62.1` / `chromium-1234` |

Invocación en este equipo: `make validate-beta MAKE=make BACKEND_PYTHON="$PWD/backend/.venv/Scripts/python.exe"`.

| Paso | Resultado | Duración / notas |
|---|---|---|
| `make verify` | Aprobado | Ruff sin hallazgos; 36 pytest (cobertura 83,78 %); ESLint 0 avisos; tsc; 40 vitest en 9 archivos; `next build` |
| `make bootstrap` | Aprobado | Servicios saludables; `scripts/keycloak-theme.sh` dejó `loginTheme: openiotdata` en el realm existente |
| `make seed` repetido | Aprobado | Seed idempotente sin duplicados |
| `make check` inicial | Aprobado | Nginx, frontend, API, OIDC discovery, MinIO y **Tema de login** `OK` |
| `make e2e` | Aprobado | OIDC → CSV → ClamAV → Parquet → publicación → consulta/mapa/descarga → batch idempotente |
| `make e2e-ui` escritorio | Aprobado | Registro con el tema nuevo, publicación y moderación (`chromium`); 2/2 |
| `make e2e-ui` móvil 375 px | Aprobado | Mismo recorrido (`mobile`); 2/2 (4/4 en 2.0 m) |
| `make check` final | Aprobado | Todos los servicios y endpoints saludables, incluido «Tema de login» |

Comprobaciones adicionales del tema (Playwright + axe-core, 1280 px y 375 px): login,
login con error, registro, registro con errores y restablecer contraseña sin violaciones
WCAG 2.1 A/AA ni desbordamiento horizontal.

Incidencias: ninguna nueva. La corrida usó un ajuste local, no confirmado, del filtro de
Chromium de `scripts/validate-beta.sh` (en Windows las rutas usan `\`). El script
versionado conserva el estándar Linux; el procedimiento equivalente para Windows está
en la sección «Ejecución en Windows (Git Bash)» del README.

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
