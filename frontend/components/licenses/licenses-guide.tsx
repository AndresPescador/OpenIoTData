import { Check, ExternalLink, Minus, Scale, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { LICENSES, type OpenLicense } from "@/lib/licenses";

function Flag({ value, yes, no }: { value: boolean; yes: string; no: string }) {
  return (
    <span className={value ? "license-flag license-flag--yes" : "license-flag"}>
      {value ? <Check aria-hidden="true" size={15} /> : <Minus aria-hidden="true" size={15} />}
      {value ? yes : no}
    </span>
  );
}

function LicenseCard({ license }: { license: OpenLicense }) {
  const headingId = `${license.anchor}-title`;
  return (
    <article className="license-card" id={license.anchor} aria-labelledby={headingId}>
      <header>
        <Badge className="license-card__id">{license.id}</Badge>
        <span className="license-card__scope">{license.steward} · {license.scope}</span>
      </header>
      <h2 id={headingId}>{license.name}</h2>
      <p className="license-card__summary">{license.summary}</p>
      <dl className="license-card__facts">
        <div><dt>Copiar y redistribuir</dt><dd><Flag value={license.permits.copy} yes="Permitido" no="No permitido" /></dd></div>
        <div><dt>Modificar y adaptar</dt><dd><Flag value={license.permits.modify} yes="Permitido" no="No permitido" /></dd></div>
        <div><dt>Uso comercial</dt><dd><Flag value={license.permits.commercial} yes="Permitido" no="No permitido" /></dd></div>
        <div><dt>Atribución</dt><dd><Flag value={license.requires.attribution} yes="Obligatoria" no="No obligatoria" /></dd></div>
        <div><dt>Compartir igual</dt><dd><Flag value={license.requires.shareAlike} yes="Obligatorio" no="No obligatorio" /></dd></div>
      </dl>
      <h3>Cuándo conviene usarla</h3>
      <p>{license.whenToUse}</p>
      <h3>Ten en cuenta</h3>
      <p>{license.notes}</p>
      <a className="text-link" href={license.legalUrl} target="_blank" rel="noopener noreferrer">
        Texto legal oficial de {license.id} <ExternalLink aria-hidden="true" size={15} />
        <span className="sr-only"> (sitio externo en inglés; se abre en una pestaña nueva)</span>
      </a>
    </article>
  );
}

export function LicensesGuide() {
  return (
    <main className="page-shell licenses-page" id="main-content">
      <header className="page-heading">
        <h1><Scale aria-hidden="true" size={34} /> Licencias de datos abiertos</h1>
        <p>Todo dataset publicado en OpenIoTData declara una licencia abierta. Esta guía resume qué permite y qué exige cada una para que puedas elegir al publicar y saber cómo reutilizar.</p>
      </header>

      <aside className="licenses-disclaimer" role="note" aria-label="Aviso legal">
        <TriangleAlert aria-hidden="true" size={20} />
        <p><strong>Esta guía no constituye asesoría jurídica.</strong> Es un resumen orientativo: en caso de duda prevalece el texto legal oficial de cada licencia. Quien publica es responsable de tener derecho a compartir los datos con la licencia elegida.</p>
      </aside>

      <section className="licenses-compare" aria-labelledby="licenses-compare-title">
        <h2 id="licenses-compare-title">Comparación rápida</h2>
        <div className="table-scroll">
          <table>
            <caption className="sr-only">Permisos y obligaciones de las licencias ofrecidas</caption>
            <thead>
              <tr>
                <th scope="col">Licencia</th>
                <th scope="col">Tipo</th>
                <th scope="col">Copiar</th>
                <th scope="col">Modificar</th>
                <th scope="col">Uso comercial</th>
                <th scope="col">Atribución</th>
                <th scope="col">Compartir igual</th>
              </tr>
            </thead>
            <tbody>
              {LICENSES.map((license) => (
                <tr key={license.id}>
                  <th scope="row"><a href={`#${license.anchor}`}>{license.id}</a></th>
                  <td>{license.scope}</td>
                  <td><Flag value={license.permits.copy} yes="Sí" no="No" /></td>
                  <td><Flag value={license.permits.modify} yes="Sí" no="No" /></td>
                  <td><Flag value={license.permits.commercial} yes="Sí" no="No" /></td>
                  <td><Flag value={license.requires.attribution} yes="Exige" no="No exige" /></td>
                  <td><Flag value={license.requires.shareAlike} yes="Exige" no="No exige" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="license-cards">
        {LICENSES.map((license) => <LicenseCard key={license.id} license={license} />)}
      </div>

      <section className="licenses-platform" aria-labelledby="licenses-platform-title">
        <h2 id="licenses-platform-title">Cómo se aplica en OpenIoTData</h2>
        <ul>
          <li>La licencia es obligatoria para publicar: sin ella la publicación se rechaza.</li>
          <li>Se declara en el dataset y se aplica a todas sus versiones publicadas; hoy no existe una licencia distinta por versión.</li>
          <li>Los metadatos de un dataset publicado no se reescriben retroactivamente; las versiones publicadas son inmutables.</li>
          <li>«Público», «open data» o la licencia del código de la plataforma no conceden por sí solos permiso de reutilización.</li>
          <li>Al reutilizar un dataset, el bloque «Citar este dataset» de su ficha genera la atribución en BibTeX o APA.</li>
        </ul>
        <p><Link className="text-link" href="/publish">Publicar un dataset</Link> · <Link className="text-link" href="/datasets">Explorar el catálogo</Link></p>
      </section>
    </main>
  );
}
