// HTML de una columna (legible por un ATS) y PDF con Chrome headless. Sin tablas, íconos ni imágenes.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Doc, docStrings } from "./compose";
import { CvError, norm } from "./model";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
@page { size: A4; margin: 14mm 17mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #1c1c1c; font: 10pt/1.32 "Helvetica Neue", Calibri, Carlito, "Liberation Sans", Arial, sans-serif; }
h1 { margin: 0; font-size: 20pt; color: #203c5e; }
.headline { margin: 1pt 0; font-size: 11.5pt; font-weight: 700; }
.contact { margin: 0 0 3pt; font-size: 9.5pt; }
h2 { margin: 9pt 0 3pt; padding-bottom: 1pt; font-size: 10.5pt; color: #203c5e; text-transform: uppercase;
     letter-spacing: .03em; border-bottom: 1px solid #203c5e; break-after: avoid; }
p { margin: 0 0 3pt; }
ul { margin: 0 0 2pt; padding-left: 14pt; }
li { margin: 0 0 1pt; break-inside: avoid; }
.entry-title { margin: 6pt 0 0; font-weight: 700; break-after: avoid; }
.meta { margin: 0 0 1pt; font-size: 9.5pt; font-style: italic; break-after: avoid; }
.subhead { margin: 6pt 0 1pt; font-weight: 700; break-after: avoid; }
`;

export function toHtml(doc: Doc): string {
  const list = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>` : "");
  const body = doc.sections.map((s) => {
    // La experiencia anterior es un bloque compacto dentro de Experiencia, no otra sección.
    const head = s.id === "earlier" ? `<p class="subhead">${esc(s.title)}</p>` : `<h2>${esc(s.title)}</h2>`;
    return [
      head,
      ...(s.paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`),
      list((s.skills ?? []).map((k) => `<strong>${esc(k.label)}:</strong> ${esc(k.items)}`)),
      ...(s.entries ?? []).map((e) =>
        [
          `<p class="entry-title">${esc(e.title)}</p>`,
          e.meta ? `<p class="meta">${esc(e.meta)}</p>` : "",
          e.intro ? `<p>${esc(e.intro)}</p>` : "",
          list(e.bullets.map(esc)),
          ...(e.blocks ?? []).map((b) => `<p class="subhead">${esc(b.title)}</p>${list(b.bullets.map(esc))}`),
        ].join(""),
      ),
      list((s.compact ?? []).map((c) => `<strong>${esc(c.label)}${c.text ? ":" : ""}</strong> ${esc(c.text)}`)),
    ].join("");
  });
  return `<!doctype html><html lang="${doc.lang}"><head><meta charset="utf-8"><title>${esc(doc.name)} · CV</title><style>${CSS}</style></head><body><h1>${esc(doc.name)}</h1><p class="headline">${esc(doc.headline)}</p><p class="contact">${doc.contact.map(esc).join(" · ")}</p>${body.join("")}</body></html>\n`;
}

export function findChrome(): string | undefined {
  const env = process.env.JOBHUNTER_CHROME;
  if (env) return existsSync(env) ? env : Bun.which(env) ?? undefined;
  const paths = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  return paths.find(existsSync) ?? ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"].map((b) => Bun.which(b)).find(Boolean) ?? undefined;
}

const isCompletePdf = (path: string) => existsSync(path) && statSync(path).size > 0 && readFileSync(path).subarray(-1024).includes("%%EOF");

export async function toPdf(htmlPath: string, pdfPath: string): Promise<void> {
  const chrome = findChrome();
  if (!chrome) throw new CvError(["no encontré Chrome, Chromium ni Edge. Instala uno o define JOBHUNTER_CHROME con la ruta del ejecutable"]);
  rmSync(pdfPath, { force: true });
  // Perfil temporal: no toca ningún navegador abierto ni sus sesiones.
  const profile = mkdtempSync(join(tmpdir(), "jobhunter-print-"));
  const p = Bun.spawn(
    [chrome, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`,
      "--no-pdf-header-footer", `--print-to-pdf=${resolve(pdfPath)}`, pathToFileURL(resolve(htmlPath)).href],
    { stdout: "ignore", stderr: "ignore" },
  );
  // Chrome a veces no sale tras imprimir: basta con que el PDF esté completo.
  const deadline = Date.now() + 60_000;
  while (p.exitCode === null && !isCompletePdf(pdfPath) && Date.now() < deadline) await Bun.sleep(200);
  if (p.exitCode === null) p.kill();
  await p.exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  if (!isCompletePdf(pdfPath)) throw new CvError(["Chrome no generó el PDF"]);
}

export function pdfInfo(path: string) {
  const raw = readFileSync(path).toString("latin1");
  const pages = raw.match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  const box = raw.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/);
  const a4 = Boolean(box && Math.abs(Number(box[1]) - 595) < 2 && Math.abs(Number(box[2]) - 842) < 2);
  return { pages, a4 };
}

/** Una PNG por página junto al PDF, para mirarlo sin salir del proyecto. Necesita pdftoppm (poppler). */
export function previewPng(pdf: string, dir: string, stem: string, pages: number): string[] {
  if (!Bun.which("pdftoppm")) return [];
  mkdirSync(dir, { recursive: true });
  // Sin restos de una versión anterior con más páginas.
  for (const f of readdirSync(dir)) if (f.startsWith(`${stem}-`) && f.endsWith(".png")) rmSync(join(dir, f));
  if (Bun.spawnSync(["pdftoppm", "-png", "-r", "70", pdf, join(dir, stem)]).exitCode !== 0) return [];
  return Array.from({ length: pages }, (_, i) => join(dir, `${stem}-${i + 1}.png`)).filter(existsSync);
}

/** Compara el PDF con el documento. La comparación de texto necesita pdftotext (poppler). */
export function verifyPdf(path: string, doc?: Doc, never: string[] = []) {
  const info = pdfInfo(path);
  const problems: string[] = [];
  if (info.pages < 1 || info.pages > 2) problems.push(`el CV debe tener 1 o 2 páginas, tiene ${info.pages}`);
  if (!info.a4) problems.push("el tamaño de página no es A4");
  let textChecked = false;
  if (Bun.which("pdftotext")) {
    const p = Bun.spawnSync(["pdftotext", "-enc", "UTF-8", path, "-"]);
    if (p.exitCode !== 0) problems.push("pdftotext no pudo leer el PDF");
    else {
      textChecked = true;
      // Sin espacios: el PDF parte líneas donde el JSON no las tiene.
      // Sin guiones: pdftotext borra el guion de una palabra cortada al final de línea ("shift-\nright" → "shiftright").
      const squash = (s: string) => norm(s).replace(/[\s\-\u2010]+/g, "");
      const text = squash(p.stdout.toString());
      if (doc) {
        const strings = docStrings(doc).filter((s) => !doc.sections.some((x) => x.title === s));
        for (const s of strings) if (!text.includes(squash(s))) problems.push(`falta en el PDF: "${s.slice(0, 70)}"`);
        for (const s of doc.sections) if (!text.includes(squash(s.title))) problems.push(`falta la sección ${s.title}`);
      }
      for (const n of never) if (n.trim() && text.includes(squash(n))) problems.push(`el PDF contiene un dato de never_include: "${n}"`);
    }
  }
  return { ...info, textChecked, problems };
}

export const writeHtml = (doc: Doc, path: string) => writeFileSync(path, toHtml(doc));
