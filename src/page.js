const TEXTOS = {
  es: {
    titulo: "Departamento de prueba",
    intro: "Todo lo que ves aquí es inventado. Sirve para comprobar que la instalación funciona.",
    vacio: "Todavía no hay facturas.",
    cargar: "Cargar ejemplos",
    vence: "Vence",
    sin: "Sin borrador",
    decision: "Necesita tu decisión",
    aprobar: "Aprobar borrador",
    aprobado: "Aprobado por ti",
    escribir: "Borrador del recordatorio",
    guardar: "Guardar borrador",
    otro: "English",
    otroHref: "?lang=en",
  },
  en: {
    titulo: "Test department",
    intro: "Everything here is made up. It only checks that the install works.",
    vacio: "There are no invoices yet.",
    cargar: "Load examples",
    vence: "Due",
    sin: "No draft",
    decision: "Needs your decision",
    aprobar: "Approve draft",
    aprobado: "Approved by you",
    escribir: "Reminder draft",
    guardar: "Save draft",
    otro: "Español",
    otroHref: "?lang=es",
  },
};

const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapar = (valor) => String(valor).replace(/[&<>"']/g, (c) => ENTIDADES[c]);

const CSS = `
:root{color-scheme:light dark;--fondo:#f6f4ef;--tarjeta:#fff;--texto:#1c1b19;--suave:#5c5850;--linea:#d9d4c8;--accion:#0b5d4b;--sobre:#fff}
@media(prefers-color-scheme:dark){:root{--fondo:#161513;--tarjeta:#211f1c;--texto:#f3f0e9;--suave:#b9b3a7;--linea:#3a3731;--accion:#7fd6bf;--sobre:#0d1f1a}}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--texto);font:1.0625rem/1.5 system-ui,sans-serif}
main{max-width:44rem;margin:0 auto;padding:1.5rem 1rem 3rem}header{display:flex;gap:1rem;justify-content:space-between;align-items:baseline}
h1{font-size:1.6rem;line-height:1.2;margin:0}h2{font-size:1.15rem;margin:0}p{margin:.5rem 0}a{color:var(--accion)}
article{background:var(--tarjeta);border:1px solid var(--linea);border-radius:.75rem;padding:1rem;margin-top:1rem}
.suave{color:var(--suave)}.estado{font-weight:600}label{display:block;margin-top:.75rem}
textarea{width:100%;min-height:5rem;margin-top:.25rem;padding:.6rem;font:inherit;color:inherit;background:var(--fondo);border:1px solid var(--suave);border-radius:.5rem}
button{min-height:2.75rem;margin-top:.5rem;padding:.5rem 1rem;font:inherit;font-weight:600;color:var(--sobre);background:var(--accion);border:0;border-radius:.5rem;cursor:pointer}
:focus-visible{outline:3px solid var(--accion);outline-offset:2px}`;

function tarjeta(f, t, lang) {
  const dinero = new Intl.NumberFormat(lang === "en" ? "en-US" : "es-US", { style: "currency", currency: "USD" });
  const formulario = (accion, cuerpo) =>
    `<form method="post" action="/${accion}?lang=${lang}"><input type="hidden" name="factura_id" value="${escapar(f.factura_id)}">${cuerpo}</form>`;
  let decision;
  if (f.estado === "aprobado") {
    decision = `<p class="estado">${t.aprobado}</p><p>${escapar(f.borrador)}</p>`;
  } else {
    decision =
      (f.borrador
        ? `<p class="estado">${t.decision}</p>` + formulario("aprobar", `<p>${escapar(f.borrador)}</p><button>${t.aprobar}</button>`)
        : `<p class="suave">${t.sin}</p>`) +
      formulario(
        "borrador",
        `<label>${t.escribir}<textarea name="texto" required maxlength="600">${escapar(f.borrador ?? "")}</textarea></label><button>${t.guardar}</button>`,
      );
  }
  return `<article><h2>${escapar(f.factura_id)} · ${escapar(f.cliente)}</h2><p class="suave">${dinero.format(f.total_centavos / 100)} · ${t.vence} ${escapar(f.vence)}</p>${decision}</article>`;
}

export function pagina(facturas, lang) {
  const t = TEXTOS[lang];
  const lista = facturas.length
    ? facturas.map((f) => tarjeta(f, t, lang)).join("")
    : `<article><p>${t.vacio}</p><form method="post" action="/ejemplos?lang=${lang}"><button>${t.cargar}</button></form></article>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t.titulo}</title><style>${CSS}</style></head><body><main><header><h1>${t.titulo}</h1><a href="/${t.otroHref}">${t.otro}</a></header><p class="suave">${t.intro}</p>${lista}</main></body></html>`;
}
