<div align="center">

# OpenIoTData

**Catálogo abierto para publicar, descubrir y reutilizar datos heterogéneos de sensores IoT.**

<a href="https://github.com/AndresPescador/OpenIoTData/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://github.com/AndresPescador/OpenIoTData/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI en main"></a>
<br>
<sub>Beta local · Apache License 2.0 · FastAPI + Next.js + PostgreSQL/PostGIS</sub>

<br><br>

<a href="#inicio-rápido">Inicio rápido</a> ·
<a href="#tecnologías">Tecnologías</a> ·
<a href="#arquitectura">Arquitectura</a> ·
<a href="docs/API.md">API</a> ·
<a href="docs/HANDOFF.md">Handoff</a> ·
<a href="docs/ROADMAP.md">Roadmap</a> ·
<a href="CONTRIBUTING.md">Contribuir</a> ·
<a href="LICENSE">Licencia</a>

</div>

> Este repositorio contiene una beta funcional para desarrollo local. Los datos de demostración son ilustrativos: no representan mediciones verificadas ni una validación científica.

## Qué ofrece

| Capacidad | Resultado |
|---|---|
| Publicación reproducible | Carga CSV, TSV, JSON, NDJSON, Parquet o GeoJSON; el original se conserva y se genera un derivado Parquet. |
| Catálogo público | Descubrimiento, filtros, paginación, fichas de dataset y consulta segura sin exponer SQL libre. |
| Geografía y series temporales | Mapeo de tiempo, sensor y coordenadas; cobertura PostGIS, puntos y visualizaciones. |
| Reutilización | Previsualización, consulta parametrizada, mapa y descarga versionada del original o normalizado. |
| Ingesta continua | Lotes append-only con tokens limitados por dataset e `Idempotency-Key`, disponible mediante API. |
| Citación y métricas | Cita BibTeX/APA y enlace canónico por versión publicada; página `/stats` y `GET /api/v1/stats` con agregados reales del catálogo. |

## Inicio rápido

Requisitos:

- Docker Engine 24+ y Docker Compose v2.20+.
- Aproximadamente 10–12 GB de RAM disponibles; ClamAV reserva hasta 3 GB porque cargar y actualizar firmas produce picos importantes.
- Python 3.12 y Node.js 22 para la puerta de calidad local.
- `curl` y `make` para los comandos auxiliares; `jq` y `sha256sum` para `make e2e`.
- Chromium de Playwright, instalable una vez con `make setup-e2e`.

En Windows, siga además [Ejecución en Windows (Git Bash)](#ejecución-en-windows-git-bash).

Arranque completo:

```bash
cp .env.example .env
make bootstrap
```

`make bootstrap` valida Compose, construye las imágenes, espera los healthchecks, aplica las migraciones desde el arranque de `api`, ejecuta el seed idempotente y verifica los endpoints. La primera ejecución puede tardar varios minutos mientras ClamAV descarga o carga sus firmas.

Abra [http://openiotdata.localhost:8080](http://openiotdata.localhost:8080). Si el navegador no resuelve subdominios `.localhost`, use [http://localhost:8080](http://localhost:8080); Keycloak seguirá anunciando el issuer canónico `openiotdata.localhost`.

Para el registro/inicio de sesión del E2E, mantenga el hostname canónico o defina `PLAYWRIGHT_BASE_URL` a una URL que comparta ese origen con Keycloak, ya que las cookies OIDC son same-origin.

Comandos habituales:

```bash
make up       # construir e iniciar
make wait     # esperar servicios saludables
make seed     # recargar datos ilustrativos, sin duplicarlos
make check    # comprobar Compose, endpoints y tema de login
make keycloak-theme # aplicar el tema de login a un realm ya existente
make e2e      # publicar/consultar/descargar un dataset temporal y archivarlo
make e2e-ui   # probar el recorrido crítico desde Chromium y móvil
make setup-e2e # instalar Chromium de Playwright
make validate-beta # ejecutar la validación integral y la salud final
make verify   # lint, tipos, pruebas, build y configuración
make logs     # seguir logs
make down     # detener sin borrar volúmenes
make backup   # exportar PostgreSQL y objetos
```

No use `docker compose down -v` salvo que quiera eliminar de forma irreversible la base de datos, los objetos y las firmas locales.

## Tecnologías

<table>
  <tr>
    <th align="center">Experiencia</th>
    <th align="center">Plano de control</th>
    <th align="center">Datos y cálculo</th>
    <th align="center">Runtime local</th>
  </tr>
  <tr valign="top">
    <td align="center">
      <a href="https://nextjs.org/"><img src="docs/assets/technologies/nextdotjs.svg" width="42" height="42" alt="Next.js"></a><br>
      <sub>Next.js · React + TypeScript</sub>
    </td>
    <td align="center">
      <a href="https://fastapi.tiangolo.com/"><img src="docs/assets/technologies/fastapi.svg" width="42" height="42" alt="FastAPI"></a><br>
      <sub>FastAPI · API modular</sub><br><br>
      <a href="https://www.keycloak.org/"><img src="docs/assets/technologies/keycloak.svg" width="42" height="42" alt="Keycloak"></a><br>
      <sub>Keycloak · OIDC</sub>
    </td>
    <td align="center">
      <a href="https://www.postgresql.org/"><img src="docs/assets/technologies/postgresql.svg" width="38" height="38" alt="PostgreSQL"></a><br>
      <sub>PostgreSQL + PostGIS</sub><br><br>
      <a href="https://redis.io/"><img src="docs/assets/technologies/redis.svg" width="38" height="38" alt="Redis"></a>
      <a href="https://docs.celeryq.dev/"><img src="docs/assets/technologies/celery.svg" width="38" height="38" alt="Celery"></a><br>
      <sub>Redis · Celery</sub><br><br>
      <a href="https://min.io/"><img src="docs/assets/technologies/minio.svg" width="38" height="38" alt="MinIO"></a>
      <a href="https://duckdb.org/"><img src="docs/assets/technologies/duckdb.svg" width="38" height="38" alt="DuckDB"></a>
      <a href="https://arrow.apache.org/"><img src="docs/assets/technologies/apachearrow.svg" width="38" height="38" alt="Apache Arrow"></a><br>
      <sub>MinIO · DuckDB · PyArrow</sub><br><br>
      <a href="https://github.com/Cisco-Talos/clamav"><strong>ClamAV</strong></a><br>
      <sub>antivirus fail-closed</sub>
    </td>
    <td align="center">
      <a href="https://www.docker.com/"><img src="docs/assets/technologies/docker.svg" width="42" height="42" alt="Docker"></a><br>
      <sub>Docker Compose</sub><br><br>
      <a href="https://nginx.org/"><img src="docs/assets/technologies/nginx.svg" width="42" height="42" alt="NGINX"></a><br>
      <sub>NGINX · same-origin gateway</sub>
    </td>
  </tr>
</table>

Las fuentes, versiones y atribuciones de los SVG están documentadas en [docs/assets/technologies/README.md](docs/assets/technologies/README.md). Las marcas pertenecen a sus titulares.

## Arquitectura

<p align="center">
  <a href="docs/diagrams/openiotdata-architecture.html">
    <img src="docs/assets/readme/openiotdata-architecture.png" alt="Arquitectura de despliegue de OpenIoTData: clientes, plano de control y plano de datos y cálculo" width="100%">
  </a>
</p>

La vista completa del diagrama se puede abrir en [HTML](docs/diagrams/openiotdata-architecture.html) o en la documentación de [arquitectura](docs/ARCHITECTURE.md).

OpenIoTData usa un monolito modular: una API mantiene catálogo, publicación, consulta, identidad y moderación; Celery separa el trabajo intensivo. Nginx sirve frontend, API e identidad bajo un mismo origen.

### Responsabilidad de cada almacenamiento

- **PostgreSQL/PostGIS:** datasets, versiones, recursos, campos inferidos, trabajos, permisos, auditoría y coberturas geográficas.
- **MinIO/S3:** originales inmutables, lotes NDJSON y derivados Parquet. El bucket es privado; la API entrega URLs temporales firmadas.
- **Redis:** cola y resultados transitorios de Celery, no fuente de verdad.
- **DuckDB/PyArrow:** inferencia, normalización y consultas parametrizadas sobre Parquet. No se acepta SQL del usuario.

No se crea una tabla SQL por dataset. El motivo y sus consecuencias están registrados en [ADR-0002](docs/adr/0002-schema-on-read.md).

## Flujo de publicación

<p align="center">
  <a href="docs/diagrams/openiotdata-ingestion-flow.html">
    <img src="docs/assets/readme/openiotdata-ingestion-flow.png" alt="Flujo de publicación de OpenIoTData: borrador, carga, escaneo, procesamiento, mapeo, publicación y reutilización" width="100%">
  </a>
</p>

La vista completa del flujo está disponible en [HTML](docs/diagrams/openiotdata-ingestion-flow.html); sus límites y dependencias se explican en la documentación de [arquitectura](docs/ARCHITECTURE.md). Los originales no se mutan; cada publicación crea una versión reproducible.

1. El publicador inicia sesión en Keycloak desde el frontend mediante OIDC Authorization Code + PKCE. El recorrido reproducible por `curl` de [docs/API.md](docs/API.md) usa password grant exclusivamente como atajo local; no representa el flujo del navegador ni debe habilitarse en producción.
2. Crea un borrador con título, descripción y metadatos mínimos.
3. Sube CSV, TSV, JSON, NDJSON, Parquet o GeoJSON. Para archivos grandes se solicita una URL firmada y se confirma el checksum SHA-256.
4. ClamAV examina el recurso; el worker infiere campos, calcula estadísticas limitadas y normaliza a Parquet.
5. Revisa el esquema y, si aplica, mapea tiempo, latitud, longitud, sensor, variables y unidades.
6. La publicación exige que el dataset tenga una licencia declarada (CC BY 4.0, CC BY-SA 4.0, CC0 1.0, ODC-By 1.0, ODbL 1.0 o PDDL 1.0, explicadas en la guía `/licencias`) y que todos los recursos estén listos. La versión publicada queda inmutable; el modelo actual no guarda una licencia independiente por versión.
7. Cualquier visitante puede buscar, previsualizar, consultar, ubicar en el mapa y descargar.

La interfaz REST detallada está en [docs/API.md](docs/API.md) y el recorrido con `curl` en [docs/INGESTION.md](docs/INGESTION.md).

## Servicios y puertos locales

| Servicio | URL o puerto | Acceso |
|---|---:|---|
| Aplicación vía Nginx | `http://localhost:8080` | Público local |
| Frontend directo | `http://localhost:3000` | Sólo diagnóstico |
| API directa | `http://localhost:8000` | Sólo diagnóstico |
| OpenAPI | `http://localhost:8000/api/v1/docs` | Público local |
| Keycloak | `http://openiotdata.localhost:8080/auth` | Mismo origen |
| Consola MinIO | `http://localhost:9001` | Administrador local |
| API MinIO | `http://localhost:9000` | URLs firmadas/local |
| PostgreSQL/PostGIS | `127.0.0.1:5432` | Administrador local |
| Redis | `127.0.0.1:6379` | Administrador local |
| ClamAV | `127.0.0.1:3310` | Administrador local |

Todos los puertos salvo el proxy web están ligados a `127.0.0.1`. La comunicación de la aplicación usa una red de datos interna; PostgreSQL, Redis y MinIO reciben además una red `diagnostics` exclusivamente para que Docker publique esos puertos en el host local. ClamAV usa una red separada para actualizar firmas. En producción deben retirarse tanto `diagnostics` como los puertos administrativos.

### Credenciales exclusivamente demo

| Uso | Usuario | Contraseña |
|---|---|---|
| Publicador Keycloak | `demo.publisher` | `publisher-local-only` |
| Moderador Keycloak | `demo.moderator` | `moderator-local-only` |
| Administrador Keycloak | `admin` | `admin-local-only` |
| MinIO | `openiotdata` | `openiotdata-minio-local-only` |
| PostgreSQL | `openiotdata` | `openiotdata-local-only` |

Estas credenciales se importan para facilitar el desarrollo. Nunca deben reutilizarse en una red compartida o producción. Cambie todos los valores de `.env`; no suba ese archivo al repositorio. `DEV_AUTH_BYPASS` permanece en `false` en Compose y la API prohíbe activarlo fuera de `development` o `test`.

## Ingesta continua por API

Un propietario crea un token limitado al dataset con el scope `records:write`. Luego envía lotes append-only a:

```text
POST /api/v1/datasets/{dataset_id}/records:batch
```

Cada observación exige `observed_at` y un objeto libre `data`; `sensor_id`, `location` GeoJSON y `metadata` son opcionales. Cada solicitud requiere `Idempotency-Key`, acepta como máximo 10.000 registros o 10 MiB y devuelve `202 Accepted`. Repetir la misma clave para el mismo dataset devuelve el trabajo existente sin duplicar datos.

La interfaz de gestión permite crear nuevas versiones, cargar recursos y publicar
snapshots, emitir/listar/revocar tokens de ingesta y archivar datasets propios. El
secreto de un token se muestra sólo al crearlo. Las cuentas con rol `moderator` o
`admin` pueden revisar y resolver reportes en `/admin`; los reportes comunitarios se
crean mediante la API.

## Desarrollo sin Docker para la aplicación

La infraestructura puede seguir en contenedores mientras API y frontend se ejecutan en el host.

Backend:

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.lock
cd backend
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=/api/v1 NEXT_PUBLIC_DEMO_MODE=false npm run dev
```

El modo demo es explícito. Para abrir el frontend sin API y con datos ilustrativos, use `cd frontend && npm run dev:demo`; nunca se debe usar ese modo para verificar la disponibilidad del backend. En el flujo normal, `NEXT_PUBLIC_DEMO_MODE` debe permanecer en `false` y los errores de la API se muestran al usuario.

Si se activa en Compose para una comprobación aislada, reconstruya `frontend` para que la variable pública quede incluida en el bundle:

```bash
NEXT_PUBLIC_DEMO_MODE=true docker compose build frontend
```

La pantalla de inicio de sesión de Keycloak (tema propio `openiotdata`, con la misma identidad visual del portal) permite crear una cuenta local mediante “Crear cuenta”. Las cuentas locales pueden publicar datasets y el catálogo sigue siendo anónimo para lectura.

Para el proxy de mismo origen, use la pila Compose. El frontend compilado recibe `NEXT_PUBLIC_API_URL=/api/v1`; Nginx conserva la URI al enviarla a FastAPI, por lo que nunca se duplica `/api/v1`.

## Pruebas locales

```bash
make lint
make test
make verify
make setup-e2e
make validate-beta
docker compose config --quiet
bash -n scripts/*.sh
```

`make test` ejecuta 36 pruebas backend y 40 frontend. Cada caso backend expira a los
60 segundos y produce un volcado de stacks a los 45 segundos. `make validate-beta`
es la puerta manual canónica: ejecuta calidad, arranque, repetición idempotente del
seed, salud, E2E API, E2E de navegador en escritorio/móvil y salud final. La evidencia se registra en
[`docs/VALIDATION.md`](docs/VALIDATION.md).

`make e2e-ui` necesita la pila levantada con `make bootstrap` y Chromium de Playwright instalado:

```bash
make setup-e2e
```

La pila local reserva aproximadamente 10–12 GB de RAM, principalmente por ClamAV.

## Ejecución en Windows (Git Bash)

Los scripts y el `Makefile` siguen el estándar Linux (`bash`, rutas `/`, `.venv/bin`). En
Windows funcionan desde **Git Bash** (no desde PowerShell ni `cmd`) con los ajustes
siguientes, que se pasan en la invocación y no requieren modificar archivos versionados.

### 1. Herramientas

| Herramienta | Instalación en Windows | Comprobación en Git Bash |
|---|---|---|
| Git for Windows (incluye Git Bash, `curl` y `sha256sum`) | <https://git-scm.com/download/win> | `bash --version` |
| Docker Desktop con backend WSL 2 | <https://www.docker.com/products/docker-desktop/> | `docker compose version` |
| GNU Make (no viene con Git for Windows) | GnuWin32 Make 3.81 en `C:\Program Files (x86)\GnuWin32\bin`, añadido al `PATH` | `make --version` |
| `jq` (para `make e2e`) | `winget install jqlang.jq` | `jq --version` |
| Python 3.12 | <https://www.python.org/downloads/windows/> (lanzador `py`) | `py -3.12 --version` |
| Node.js 22 | <https://nodejs.org/> | `node --version` |

Si una sesión de Git Bash ya abierta no ve `make`, añada a `~/.bashrc`:

```bash
export PATH="/c/Program Files (x86)/GnuWin32/bin:$PATH"
```

### 2. Hostname canónico

Chromium resuelve `*.localhost` por sí solo, pero el cliente HTTP de Playwright
(`make e2e-ui`) no. Añada esta línea a `C:\Windows\System32\drivers\etc\hosts` (editor
abierto como administrador):

```text
127.0.0.1 openiotdata.localhost
```

### 3. Dependencias locales

En Windows el intérprete del entorno virtual está en `Scripts/python.exe`, no en
`bin/python`. `uvloop` (dependencia opcional de `uvicorn[standard]`, fijada en
`backend/requirements.lock`) no se instala en Windows y las pruebas no la usan, por lo
que se omite:

```bash
py -3.12 -m venv backend/.venv
# Copias sin uvloop dentro de backend/.venv/ (ignorado por git). No use /tmp: el Python
# nativo de Windows no ve el /tmp de Git Bash.
grep -v '^uvloop==' backend/requirements.lock > backend/.venv/requirements-windows.lock
sed 's#^-r requirements.lock#-r requirements-windows.lock#' \
  backend/requirements-dev.lock > backend/.venv/requirements-dev-windows.lock
backend/.venv/Scripts/python.exe -m pip install -r backend/.venv/requirements-dev-windows.lock
(cd frontend && npm ci && npx playwright install chromium)
```

### 4. Variables para `make`

GnuWin32 expande `$(MAKE)` a `C:/Program Files (x86)/GnuWin32/bin/make` sin comillas, lo
que rompe las recetas recursivas (`syntax error near unexpected token '('`). Pase
`MAKE=make` y el intérprete de Windows en cada invocación:

```bash
export BACKEND_PYTHON="$PWD/backend/.venv/Scripts/python.exe"
make verify MAKE=make BACKEND_PYTHON="$BACKEND_PYTHON"
make test   MAKE=make BACKEND_PYTHON="$BACKEND_PYTHON"
```

`make bootstrap`, `make check`, `make seed`, `make e2e`, `make e2e-ui` y
`make keycloak-theme` no necesitan variables adicionales.

### 5. `make validate-beta` en Windows

`scripts/validate-beta.sh` comprueba Chromium filtrando la salida de
`npx playwright install --list` por `/chromium-`; en Windows esa salida usa `\`, por lo
que el script se detiene con «Chromium de Playwright no está disponible» aunque esté
instalado. Ejecute la misma secuencia de la puerta manualmente, en el mismo orden:

```bash
export BACKEND_PYTHON="$PWD/backend/.venv/Scripts/python.exe"
(cd frontend && npx playwright install --list | grep -i chromium-)   # confirmar Chromium
make verify MAKE=make BACKEND_PYTHON="$BACKEND_PYTHON" \
  && make bootstrap && make seed && make check \
  && make e2e && make e2e-ui && make check
```

Registre el resultado en [`docs/VALIDATION.md`](docs/VALIDATION.md) como en Linux.

### 6. Rutas dentro de contenedores

Git Bash convierte los argumentos que empiezan por `/` en rutas de Windows
(`/opt/keycloak` → `C:/Program Files/Git/opt/keycloak`). Al ejecutar comandos manuales
dentro de un contenedor, desactive la conversión:

```bash
MSYS_NO_PATHCONV=1 docker compose exec -T keycloak ls /opt/keycloak/themes
```

Los scripts del repositorio ya no dependen de esa conversión.

## Seguridad y gobierno de datos

Las cargas son contenido hostil. En local, la API y el worker esperan a ClamAV saludable y `CLAMAV_REQUIRED=true`; fallan cerrados si el escaneo no está disponible. Además:

- extensiones y firmas de archivo permitidas, nombres internos generados y checksums;
- límites en el borde de 64 KiB para JSON general (incluido `query`), 10 MiB para lotes REST y 1 GiB para multipart, además de 20 GiB por cuenta;
- workers sin capacidades Linux, sistema de archivos de sólo lectura, temporales acotados y sin red externa;
- bucket privado, tokens API hasheados y revocables, versiones inmutables y auditoría;
- CORS explícito, rate limiting y cabeceras de seguridad en API/Nginx;
- reducción de precisión disponible para ubicaciones sensibles;
- licencia de dataset obligatoria y canal de reporte comunitario.

La CSP local permite scripts inline por el arranque de Next.js. En producción debe sustituirse por nonces/hashes. Consulte [SECURITY.md](SECURITY.md) y la [política de publicación](docs/DATASET_POLICY.md).

## Respaldos y recuperación

```bash
make backup
```

El comando crea `backups/<fecha-UTC>/postgres.dump`, una copia lógica del bucket en `minio/`, un manifiesto y `SHA256SUMS`. `backups/` está ignorado por Git, pero puede contener información sensible y debe cifrarse fuera del equipo.

Compruebe un respaldo:

```bash
cd backups/20260823T120000Z
sha256sum --check SHA256SUMS
```

Pruebe la recuperación en una instancia separada, nunca sobre la única copia:

```bash
createdb -h 127.0.0.1 -U openiotdata openiotdata_restore
pg_restore -h 127.0.0.1 -U openiotdata -d openiotdata_restore --no-owner postgres.dump
```

Los objetos pueden restaurarse con `mc mirror` hacia un bucket vacío. PostgreSQL y MinIO forman una sola unidad lógica: restaure ambos desde el mismo corte. Defina RPO/RTO, cifrado, retención y pruebas periódicas antes de producción.

## Paso a producción

La configuración Compose es deliberadamente local. Antes de publicar en Internet:

- fijar imágenes por digest y generar SBOM/escaneo de dependencias;
- usar TLS, dominio real, cookies seguras y una CSP con nonce; retirar puertos administrativos;
- usar secretos administrados, rotarlos y eliminar usuarios/credenciales demo;
- ejecutar Keycloak con `start`, una base aislada, correo verificado, MFA para moderadores y protección de fuerza bruta revisada;
- usar PostgreSQL/PostGIS y S3 administrados o con alta disponibilidad, cifrado, versionado y políticas de ciclo de vida;
- autenticar/cifrar Redis, separar cola de resultados y limitar egress del worker;
- ejecutar migraciones como job único, no al arrancar cada réplica;
- aislar procesadores de archivos con límites de CPU, memoria, tiempo y red; mantener ClamAV actualizado;
- centralizar logs, métricas y trazas; alertar por errores de ingesta, cola, cuota, latencia y almacenamiento;
- sustituir el rate limiter en memoria por uno distribuido y probar carga, recuperación y moderación;
- revisar privacidad, términos, eliminación legal y publicación de coordenadas sensibles.

La transición a ClickHouse, Trino o tiles vectoriales sólo se justifica con datos de volumen y concurrencia. La API pública debe mantenerse estable al cambiar el motor.

## Estructura

```text
backend/                 FastAPI, modelos, workers y migraciones
frontend/                Next.js y experiencia del catálogo
infra/                   Nginx, realm y tema de login de Keycloak, inicialización PostGIS
scripts/                 bootstrap, seed, checks y backups
docs/                    API, ingesta, handoff, roadmap, validación, políticas y ADR
docker-compose.yml       pila local completa
```

## Contribuir y licencias

Consulte [CONTRIBUTING.md](CONTRIBUTING.md) y [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). El código se distribuye bajo [Apache License 2.0](LICENSE). Esa licencia no se aplica automáticamente a los datasets: cada publicador debe escoger y declarar una licencia de datos compatible con sus derechos. La guía pública `/licencias` resume qué permite y qué exige cada licencia ofrecida; no constituye asesoría jurídica.
