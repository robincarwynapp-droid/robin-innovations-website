import { commonCatalog } from "./locales/common";
import { portalCatalog } from "./locales/portal";
import { activityCatalog } from "./locales/activity";
import { pricingCatalog } from "./locales/pricing";
import {
  professionalAssignmentCatalog,
  professionalNetworkCatalog,
  professionalReviewCatalog,
} from "./locales/professional-network";

export type Lang = "en" | "es";

const D = {
  tagline: { en: "Live More, Robin the Rest!", es: "¡Vive más, Robin se encarga del resto!" },
  dashboard: { en: "Dashboard", es: "Panel" },
  back: { en: "Back", es: "Atrás" },
  newEstimate: { en: "New Estimates", es: "Nuevos Presupuestos" },
  quickQuote: { en: "Quick Quote", es: "Cotización Rápida" },
  clients: { en: "Clients", es: "Clientes" },
  calendar: { en: "Calendar", es: "Calendario" },
  team: { en: "My Team", es: "Mi Equipo" },
  settings: { en: "Settings", es: "Ajustes" },
  messages: { en: "Messages", es: "Mensajes" },
  comingUp: { en: "Coming Up", es: "Próximos Trabajos" },
  assignments: { en: "Assignments", es: "Asignaciones" },
  updates: { en: "Updates", es: "Novedades" },
  accept: { en: "Accept", es: "Aceptar" },
  decline: { en: "Decline", es: "Rechazar" },
  save: { en: "Save", es: "Guardar" },
  add: { en: "Add", es: "Agregar" },
  remove: { en: "Remove", es: "Quitar" },
  next: { en: "Next", es: "Siguiente" },
  prev: { en: "Previous", es: "Anterior" },
  send: { en: "Send", es: "Enviar" },
  appearance: { en: "Appearance / Mood", es: "Apariencia / Ánimo" },
  business: { en: "My Business", es: "Mi Negocio" },
  supplies: { en: "Supplies", es: "Materiales" },
  language: { en: "Language", es: "Idioma" },
  demoData: { en: "Demo Data", es: "Datos Demo" },
  profile: { en: "My Profile", es: "Mi Perfil" },
  noJobs: { en: "Nothing scheduled.", es: "Nada programado." },
  switchRole: { en: "Switch portal", es: "Cambiar portal" },
  demoBanner: {
    en: "Demo prototype · data is saved only in this browser · no real sign-in or payments",
    es: "Prototipo demo · datos guardados solo en este navegador · sin inicio de sesión ni pagos reales",
  },
  askRobin: { en: "Ask Robin…", es: "Pregúntale a Robin…" },
  estimates: { en: "Estimates", es: "Presupuestos" },
  jobs: { en: "Jobs", es: "Trabajos" },
} as const;

export type TKey = keyof typeof D;
export const t = (lang: Lang, k: TKey) => tr(lang, D[k].en);

/** The only place the first name is rendered. */
export function greeting(firstName: string, lang: Lang) {
  const name = firstName.trim() || (lang === "es" ? "amigo" : "friend");
  return lang === "es" ? `¡Bienvenido de nuevo, ${name}!` : `Welcome back, ${name}!`;
}

/** UI vocabulary is translated at render time; saved identifiers and user content stay intact. */
export const translationCatalog: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.values(D).map(({ en, es }) => [en, es])),
  ...commonCatalog,
  ...portalCatalog,
  ...activityCatalog,
  ...pricingCatalog,
  ...professionalNetworkCatalog,
  ...professionalReviewCatalog,
  ...professionalAssignmentCatalog,
  "Open client profile": "Abrir ficha del cliente",
  "Search clients": "Buscar clientes",
  "No matching clients.": "No se encontraron clientes.",
  "Payment outstanding": "Pago pendiente",
  "Payment overdue": "Pago vencido",
  "Payment terms": "Condiciones de pago",
  Saved: "Guardado",
  "Could not save drawing draft.": "No se pudo guardar el borrador del dibujo.",
  "Contractor dashboard is unavailable.": "El panel del contratista no está disponible.",
  "Employee dashboard is unavailable.": "El panel del empleado no está disponible.",
  "Received Work": "Trabajo recibido",
  "Six months {price} · 20% savings": "Seis meses {price} · 20 % de ahorro",
  "Free contractor and subcontractor accounts · {price}":
    "Cuentas gratuitas de contratistas y subcontratistas · {price}",
  "Three eligible Active Team Members included":
    "Incluye tres miembros activos elegibles del equipo",
  "per additional Active Team Member at activation and each monthly renewal":
    "por cada miembro activo adicional al activarlo y en cada renovación mensual",
  "Active Team Member count is unavailable.":
    "El número de miembros activos del equipo no está disponible.",
  "Active Team Members": "Miembros activos del equipo",
  "Additional Active Team Members": "Miembros activos adicionales del equipo",
  "Remove an additional member at least 48 hours before renewal to avoid the next member charge. Access ends when the member is removed.":
    "Elimina al miembro adicional al menos 48 horas antes de la renovación para evitar el próximo cargo. El acceso termina al eliminar al miembro.",
  "Customize dashboard": "Personalizar panel",
  "Save layout": "Guardar distribución",
  "Restore default": "Restaurar distribución predeterminada",
  "Widget size": "Tamaño del elemento",
  Short: "Corto",
  Medium: "Mediano",
  Long: "Largo",
  Default: "Predeterminado",
  "Drag widget": "Arrastrar elemento",
  "Move widget earlier": "Mover elemento hacia arriba",
  "Move widget later": "Mover elemento hacia abajo",
  "Could not save your dashboard layout.": "No se pudo guardar la distribución del panel.",
  "Some measurements are missing.": "Faltan algunas medidas.",
  "Insufficient geometry for reliable calculations.":
    "No hay suficiente geometría para obtener cálculos fiables.",
  "Correct measurements": "Corregir medidas",
  "Accept and save measurements": "Aceptar y guardar las medidas",
  "Professional Contact": "Contacto profesional",
  "Search by business or name": "Buscar por empresa o nombre",
  "No saved Business Cards.": "No hay tarjetas profesionales guardadas.",
  "Paid Invoices": "Facturas pagadas",
  "Pending Invoices": "Facturas pendientes",
  "Overdue Invoices": "Facturas vencidas",
  "All Clients": "Todos los clientes",
  Overdue: "Vencido",
  "Pending Payment": "Pago pendiente",
  Paid: "Pagado",
  "Remove saved card": "Quitar tarjeta guardada",
  "Remove saved card?": "¿Quitar tarjeta guardada?",
  "This removes the card from your saved contacts. Existing connections stay active.":
    "Esto quita la tarjeta de tus contactos guardados. Las conexiones existentes siguen activas.",
  "Due upon receipt": "Pagadero al recibir",
  "Due by specified date": "Pagadero en la fecha indicada",
  "Due date": "Fecha de vencimiento",
  "Due date not set": "Sin fecha de vencimiento",
  "Invoice due date": "Fecha de vencimiento de la factura",
  "Edit due date": "Editar fecha de vencimiento",
  "Set due date": "Establecer fecha de vencimiento",
  "Save due date": "Guardar fecha de vencimiento",
  "Enter a valid invoice due date.": "Ingresa una fecha de vencimiento válida.",
  "This invoice is unavailable for payment terms changes.":
    "Las condiciones de pago de esta factura no se pueden cambiar.",
  "Invoice terms changed. Reopen the editor and try again.":
    "Las condiciones de pago cambiaron. Vuelve a abrir el editor e inténtalo de nuevo.",
  "Could not save the invoice due date.": "No se pudo guardar la fecha de vencimiento.",
  "Billing not recorded": "Facturación sin registrar",
  "No completed work": "Sin trabajos completados",
  "Outstanding invoices": "Facturas pendientes",
  "No outstanding invoices.": "No hay facturas pendientes.",
  Today: "Hoy",
  Invoices: "Facturas",
  "No invoices.": "No hay facturas.",
  "Edit appointment": "Editar cita",
  Done: "Listo",
  "Completed Jobs": "Trabajos completados",
  "Quick Quotes": "Cotizaciones rápidas",
  "Documents and photos": "Documentos y fotos",
  "Paid in full": "Pagado en su totalidad",
  "Scheduled work": "Trabajo programado",
  "Print Estimate PDF": "Imprimir presupuesto en PDF",
  "Print Quick Quote PDF": "Imprimir cotización en PDF",
  "Invoice date": "Fecha de factura",
  "Print Invoice PDF": "Imprimir factura en PDF",
  "Print Job Ticket PDF": "Imprimir orden de trabajo en PDF",
  "Allow pop-ups to print this document.":
    "Permite las ventanas emergentes para imprimir este documento.",
  "Draw Pad": "Bloc de dibujo",
  "Floor plan": "Plano",
  "Edit drawing title": "Editar título del dibujo",
  "Choose drawing": "Elegir dibujo",
  "Room / floor title": "Título del cuarto o piso",
  "Height (ft)": "Altura (pies)",
  "Standard wall height": "Altura estándar de pared",
  Draw: "Dibujar",
  Measure: "Medir",
  Erase: "Borrar",
  Undo: "Deshacer",
  Redo: "Rehacer",
  "Insert text": "Insertar texto",
  "Switch to manual entry": "Cambiar a entrada manual",
  "Switch to drawing": "Cambiar a dibujo",
  Room: "Cuarto",
  Floor: "Piso",
  "Measured wall length": "Longitud de paredes medidas",
  "Measured wall area": "Área de paredes medidas",
  "Estimated floor area": "Área estimada del piso",
  "Room floor area": "Área del cuarto",
  "Verify and save drawing": "Revisar y guardar dibujo",
  "Save and close": "Guardar y cerrar",
  "Remove attached supplies first.": "Elimina primero los materiales vinculados.",
  "Drawing saved": "Dibujo guardado",
  "New floor": "Nuevo piso",
  "Wall measurement": "Medición de pared",
  "Entire floor": "Piso completo",
  Wall: "Pared",
  "Room name": "Nombre del cuarto",
  "New room": "Nuevo cuarto",
  "Edit room": "Editar cuarto",
  "Check measurements": "Revisar medidas",
  "Some wall measurements are missing.": "Faltan algunas medidas de paredes.",
  "Opposite walls differ by more than six inches.":
    "Las paredes opuestas difieren por más de seis pulgadas.",
  "Some room boundaries could not be verified.":
    "No se pudieron verificar algunos límites de los cuartos.",
  "Continue with missing or estimated drawing measurements?":
    "¿Continuar con medidas del dibujo incompletas o estimadas?",
  "Continue with these measurements?": "¿Continuar con estas medidas?",
  "Enter a positive length and optional height.":
    "Ingresa una longitud positiva y, opcionalmente, una altura.",
  "Assign supplies to": "Asignar materiales a",
  "Add another supply": "Agregar otro material",
  "Enter a supply name and positive quantity.":
    "Ingresa el nombre del material y una cantidad positiva.",
  "Enter a title.": "Ingresa un título.",
  "Could not save drawing draft. Check your connection.":
    "No se pudo guardar el borrador del dibujo. Revisa tu conexión.",
};

export const localeFor = (lang: Lang): "en-US" | "es-US" => (lang === "es" ? "es-US" : "en-US");

type TranslationValues = Record<string, string | number>;
const token = /\{([A-Za-z][A-Za-z0-9_]*)\}/g;
const fill = (text: string, values: TranslationValues) =>
  text.replace(token, (placeholder, key: string) =>
    values[key] === undefined ? placeholder : String(values[key]),
  );

// Older demo records store generated notices as English sentences. Recognize only
// registered templates, capture their values, and never translate the captured user text.
const templates = Object.entries(translationCatalog)
  .flatMap(([source, translated]) => {
    const keys: string[] = [];
    let cursor = 0;
    let pattern = "^";
    for (const match of source.matchAll(token)) {
      pattern +=
        source.slice(cursor, match.index).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([\\s\\S]+?)";
      keys.push(match[1]!);
      cursor = match.index! + match[0].length;
    }
    if (!keys.length) return [];
    pattern += source.slice(cursor).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
    const literalLength = source.replace(token, "").length;
    return [{ source, translated, keys, literalLength, pattern: new RegExp(pattern) }];
  })
  // Specific notices must match before generic phrases such as "{value} of {total}".
  .sort((first, second) => second.literalLength - first.literalLength);

// Catalog keys also identify notices persisted by earlier versions. Apply the
// current role label to catalog text before inserting names and other user data.
function accountTerminology(text: string, lang: Lang): string {
  if (lang === "es") {
    return text.replace(
      /\b([Ee])mplead[oa](s?)\b/g,
      (_, initial: string, plural: string) =>
        (initial === "E" ? "Subcontratista" : "subcontratista") + plural,
    );
  }
  return text
    .replace(/\b([Aa])n employee\b/g, "$1 subcontractor")
    .replace(
      /(?<!\{)\b([Ee])mployee(s?)\b/g,
      (_, initial: string, plural: string) =>
        (initial === "E" ? "Subcontractor" : "subcontractor") + plural,
    );
}

export function tr(lang: Lang, source: string, values: TranslationValues = {}): string {
  const direct = Object.hasOwn(translationCatalog, source) ? translationCatalog[source] : undefined;
  if (direct !== undefined) {
    return fill(accountTerminology(lang === "en" ? source : direct, lang), values);
  }
  for (const template of templates) {
    const match = template.pattern.exec(source);
    if (!match) continue;
    const captured = Object.fromEntries(template.keys.map((key, i) => [key, match[i + 1]!]));
    const text = accountTerminology(lang === "en" ? template.source : template.translated, lang);
    return fill(text, { ...captured, ...values });
  }
  return fill(source, values);
}

const trades = new Set([
  "Painting",
  "Drywall",
  "Flooring",
  "Roofing",
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Landscaping",
  "Concrete",
  "HVAC",
  "Tile",
  "Siding",
]);
/** Canonical trade names translate; additional skills authored by a person remain verbatim. */
export const tradeLabel = (lang: Lang, name: string) => (trades.has(name) ? tr(lang, name) : name);

/** Error boundaries may render outside StoreProvider; this only reads the existing preference. */
export function displayLanguage(): Lang {
  if (typeof document === "undefined") return "en";
  const displayed = document.documentElement.dataset["robinLanguage"];
  if (displayed === "en" || displayed === "es") return displayed;
  return document.documentElement.lang === "es" ? "es" : "en";
}

export function applyDocumentLanguage(lang: Lang) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dataset["robinLanguage"] = lang;
}
