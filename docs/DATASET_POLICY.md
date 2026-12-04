# Política mínima de publicación de datasets

Esta política orienta el MVP y no sustituye asesoría jurídica. El publicador es responsable de tener derecho a divulgar cada archivo, metadato y ubicación.

## Licencia obligatoria

Un dataset no puede publicarse sin una licencia explícita declarada en sus metadatos. El modelo actual aplica esa licencia del dataset a todas sus versiones y no guarda una licencia independiente por versión. El asistente de publicación ofrece seis licencias, siempre con estos nombres canónicos:

| Licencia | Tipo | Atribución | Compartir igual | Cuándo usarla |
|---|---|---|---|---|
| **CC BY 4.0** | contenido | sí | no | máxima reutilización citando la fuente (opción por defecto) |
| **CC BY-SA 4.0** | contenido | sí | sí | las versiones derivadas deben seguir abiertas en las mismas condiciones |
| **CC0 1.0** | contenido | no | no | el titular renuncia a sus derechos en la medida permitida |
| **ODC-By 1.0** | base de datos | sí | no | proteger una base de datos exigiendo atribución |
| **ODbL 1.0** | base de datos | sí | sí | las bases de datos derivadas que se publiquen deben seguir abiertas |
| **PDDL 1.0** | base de datos | no | no | dedicar la base de datos y su contenido al dominio público |

Todas permiten copiar, modificar y el uso comercial. La guía pública `/licencias` del portal detalla permisos, obligaciones, cuándo usar cada una y el enlace a su texto legal oficial. La lista vive en una única fuente, `frontend/lib/licenses.ts`, que comparten el asistente, el filtro del catálogo, la guía y los badges de licencia. La grafía `ODC BY 1.0` usada anteriormente se reconoce como alias de `ODC-By 1.0`.

“Público”, “open data”, la licencia del código de OpenIoTData o subir un archivo no conceden por sí solos permiso de reutilización. Una licencia personalizada debe incluir texto o enlace estable y será objeto de revisión. No se aceptará “sin licencia” para un dataset público.

## Declaraciones del publicador

Al publicar, el usuario declara que:

- controla los derechos o tiene autorización compatible con la licencia escogida;
- la descripción de fuente, transformaciones y cobertura no induce a error;
- retiró credenciales, secretos y datos personales no necesarios;
- evaluó el riesgo de coordenadas precisas y datos de infraestructura/personas;
- entiende que validación técnica no equivale a validación científica.

## Contenido no permitido

- malware, ejecutables disfrazados, bombas de descompresión o material destinado a degradar el servicio;
- contraseñas, tokens, claves privadas o credenciales de red/dispositivos;
- datos personales sensibles o identificadores directos sin base jurídica y salvaguardas;
- ubicaciones cuya divulgación crea un riesgo desproporcionado para personas, infraestructura crítica, especies u otros activos protegidos;
- contenido ilegal, obtenido sin autorización o incompatible con la licencia declarada;
- spam, descripciones engañosas o suplantación de autoría.

## Moderación y retiro

Cualquier visitante puede reportar un dataset. Los moderadores pueden poner un recurso en cuarentena, ocultarlo temporalmente o archivar el dataset mientras revisan procedencia, seguridad o derechos. El historial de auditoría debe conservar el actor, motivo y momento sin exponer públicamente datos del denunciante.

Solicitudes jurídicas o de privacidad deben enviarse por el canal privado indicado en [SECURITY.md](../SECURITY.md) hasta que exista un contacto institucional. No incluya datos personales en issues públicos.

## Calidad y cambios

- La plataforma muestra inferencia, completitud y errores técnicos; no certifica exactitud del sensor.
- Originales y versiones publicadas son inmutables. Una corrección crea una versión nueva con changelog.
- Un retiro no debe hacer pasar silenciosamente otro archivo por la versión anterior.
- Metadatos deben indicar zona horaria, unidades, CRS, frecuencia y transformaciones cuando se conozcan.
