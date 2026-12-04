# Roadmap técnico

El roadmap parte de una beta local validada; no representa compromiso de despliegue
público. Cada etapa mantiene versiones publicadas inmutables y el contrato REST salvo
un ADR y una migración explícitos.

## 0. Base verificable y traspaso — actual

- Dependencias backend resueltas para Python 3.12 y CI instalando los locks.
- Pruebas backend con timeout y diagnóstico de stack.
- Puerta `make validate-beta` con evidencia repetible.
- Guía de arquitectura, operación, seguridad, backup y continuidad.

Salida: [VALIDATION.md](VALIDATION.md) registra una ejecución integral aprobada.

## 1. Interfaz de gestión — implementada en esta entrega

- Crear versiones con changelog, cargar recursos y publicar snapshots.
- Crear, listar y revocar tokens; mostrar el secreto sólo una vez.
- Archivar un dataset mediante confirmación explícita.
- Mostrar y resolver la cola de moderación sólo con rol autorizado.
- Pruebas unitarias de adaptadores/permisos/errores y Playwright de propietario y
  moderación en escritorio y móvil.

Salida: los flujos pasan dentro de `make e2e-ui` y API/handoff ya no los describen
como capacidades «sólo API».

## 1.1 Reutilización y presentación — implementada en esta entrega

- Cita BibTeX/APA y enlace canónico de la versión publicada en la ficha del dataset.
- Seed idempotente con 7 datasets ilustrativos (seis formatos y licencias).
- `GET /api/v1/stats` y página pública `/stats` con agregados reales del catálogo.
- Guía pública `/licencias` y lista única de seis licencias con nombres canónicos.
- Tema de login y registro `openiotdata` en Keycloak, accesible a 375 px.

Salida: `make validate-beta` aprobado con evidencia en [VALIDATION.md](VALIDATION.md).

## 2. Observabilidad y resiliencia — siguiente

1. Definir métricas y SLO locales para jobs, latencia de consulta, tasa de fallo,
   tamaño de cola y crecimiento del almacenamiento.
2. Añadir reconciliación de jobs pendientes y detección de objetos huérfanos.
3. Ensayar backup/restauración completa y documentar RPO/RTO propuestos.

Salida: dashboards operativos mínimos y una restauración verificada sin cambiar el
motor analítico por anticipación.

## 3. Preparación para entorno compartido — no iniciada

TLS, secretos gestionados, eliminación de credenciales demo, CSP con nonce, MFA para
moderación, servicios administrados o endurecidos, rate limit distribuido, imágenes
por digest, SBOM, escaneo de dependencias y revisión legal/privacidad.

**Contrato de licencias (decisión de beta).** Hoy la lista de licencias vive sólo en el
frontend (`frontend/lib/licenses.ts`) y el backend acepta `license` como texto libre,
exigiendo sólo que exista al publicar. Es deliberado: en beta, tocar el backend sólo
compensa si se está cerrando el contrato de datos o si el filtrado inconsistente rompe
flujos o pruebas, y ninguna de las dos cosas ocurre mientras la lista siga iterando. El
coste conocido es que el filtro `license` distingue guiones y espacios (un dataset antiguo
con `ODC BY 1.0` no aparece al filtrar por `ODC-By 1.0`). Cuando la lista se declare
definitiva, o antes de salir de beta: exponer la lista desde el API (por ejemplo,
`GET /api/v1/licenses`), validar `license` contra ella con un ADR, normalizar el filtro y
decidir mediante migración reversible cómo tratar los valores heredados.

Salida: threat model y checklist de despliegue aprobados antes de exponer el sistema a
Internet.
