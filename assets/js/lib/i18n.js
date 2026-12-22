/**
 * Interface language (English / Spanish).
 *
 * English text lives where it always did: in index.html and in the render
 * functions. Spanish lives here. Static HTML marks translatable text with
 * data-i18n (text), data-i18n-html (trusted markup from this file only) or
 * data-i18n-attr="attr=key,attr=key". JavaScript calls t(key, englishText).
 *
 * Listing details (names, eligibility, hours text) stay in English until a
 * Spanish speaker reviews them; the page says so in Spanish mode.
 * Spanish wording here was written for this project and still needs a native
 * speaker's review before it is called final (see docs/ROADMAP.md).
 */

export const LANGS = ['en', 'es'];
const STORE_KEY = 'rvahc:lang:v1';

export const ES = {
  // Static page
  'skip': 'Saltar a la lista de lugares',
  'urgent.label': 'Ayuda urgente',
  'urgent.911.long': 'Emergencia médica',
  'urgent.911.short': 'Emergencia',
  'urgent.988.long': 'Crisis de salud mental: llame o escriba',
  'urgent.988.short': 'Crisis',
  'urgent.211.long': '¿No sabe adónde ir? Gratis, lun–vie de 9 a 5',
  'urgent.211.short': 'Ayuda · L–V 9–5',
  'nav.label': 'Principal',
  'nav.menu': 'Menú',
  'nav.find': 'Buscar atención',
  'nav.ask': 'Describa su situación',
  'nav.coverage': 'Obtener cobertura',
  'nav.urgent': 'Ayuda urgente',
  'nav.about': 'Acerca de',
  'header.saved': 'Guardados',
  'header.search': 'Buscar',
  'hero.title': 'Atención médica gratis y de bajo costo en Richmond.',
  'hero.lede': 'La atención médica no debería depender de lo que pueda pagar. Cada lugar se revisa en su propio sitio web o en una fuente oficial, con fecha, el número para llamar y quién puede ir. Si no podemos confirmarlo, lo decimos.',
  'hero.searchAria': 'Buscar atención',
  'hero.searchLabel': '¿Qué necesita?',
  'hero.placeholder': 'dentista, fiebre o 23224',
  'hero.submit': 'Buscar',
  'hero.hint': 'Una necesidad, una clínica, un código postal o una frase completa. En inglés o en español.',
  'hero.tabs': 'O elija el tipo de ayuda',
  'hero.openLink': 'Ver lugares abiertos ahora',
  'hero.mapLink': 'Abrir el mapa completo',
  'hero.mile': '1 milla',
  'hero.askNoteTitle': '¿No sabe qué buscar?',
  'hero.askNoteText': 'Describa su situación con sus propias palabras, en español o en inglés.',
  'hero.askNoteLink': 'Describir su situación',
  'find.title': 'Buscar atención',
  'find.searchAria': 'Buscar en los resultados',
  'find.searchLabel': 'Buscar lugares',
  'find.placeholder': 'Necesidad, nombre o código postal',
  'find.clear': 'Borrar búsqueda',
  'find.filters': 'Filtros',
  'find.viewAria': 'Mostrar resultados como',
  'find.listAria': 'Ver lista',
  'find.mapAria': 'Ver mapa',
  'find.list': 'Lista',
  'find.map': 'Mapa',
  'find.cost': 'Costo',
  'find.insurance': 'Su seguro',
  'find.sort': 'Orden',
  'find.chipsAria': 'Tipo de ayuda',
  'find.listLabel': 'Lugares',
  'find.mapLabel': 'Mapa de lugares. Cada lugar del mapa también está en la lista.',
  'find.mapLoading': 'Cargando el mapa…',
  'find.langNote': 'Los datos de cada lugar (nombre, requisitos y horario) están en inglés por ahora. Llame antes de ir para confirmar.',
  'ask.title': 'Describa su situación',
  'ask.lede': 'Escríbalo como lo diría. Verá lugares revisados que le sirven y por qué.',
  'ask.label': '¿Qué está pasando y qué tipo de ayuda necesita?',
  'ask.placeholder': 'Ejemplo: No tengo seguro, mi hijo tiene fiebre, vivimos en Southside y usamos el autobús',
  'ask.submit': 'Buscar opciones',
  'ask.hint': 'O pruebe uno de estos:',
  'ask.private': 'Lo que escribe se queda en este aparato. No se envía ni se guarda nada.',
  'ask.verified': 'Solo lugares revisados. Lo que no está confirmado dice “no verificado”.',
  'ask.beta': 'Herramienta en prueba, evaluada con 390 situaciones inventadas. Todavía no reconoce algunas emergencias.',
  'ask.labLink': 'Ver los resultados de las pruebas',
  'call211.title': '¿Prefiere hablar con una persona? Marque el <span class="num">211</span>.',
  'call211.text': '211 Virginia es gratis y confidencial. Especialistas atienden llamadas, mensajes y chats de <strong>lunes a viernes, de 9 a.m. a 5 p.m.</strong>, y pueden orientarle sobre vivienda, comida, salud y otra ayuda que no está en esta lista. Su búsqueda en línea funciona a cualquier hora.',
  'call211.call': 'Llamar al 211',
  'call211.online': 'Buscar en 211 Virginia en línea',
  'coverage.title': 'Puede calificar para cobertura médica sin costo.',
  'coverage.lede': 'Medicaid de Virginia cubre a adultos de 19 a 64 años con ingresos por debajo del 138% del nivel federal de pobreza. Niños y personas embarazadas pueden calificar con ingresos más altos por medio de Medicaid o FAMIS. Solicitar es gratis.',
  'coverage.apply': 'Solicitar en línea en CommonHelp',
  'coverage.call': 'Llamar a Cover Virginia:',
  'coverage.check': 'Vea en tres minutos para qué podría calificar: Medicaid, SNAP, WIC y ayuda con una factura del hospital.',
  'coverage.private': 'Privado: nada de lo que escribe sale de su aparato.',
  'coverage.note1': 'Cover Virginia atiende llamadas de lunes a viernes, de 8 a.m. a 7 p.m. (TTY: 1-888-221-1590). También puede solicitar en su Departamento de Servicios Sociales local.',
  'coverage.note2': 'Una decisión puede tardar hasta 45 días. Health Brigade y CrossOver pueden ayudar a sus pacientes a solicitar.',
  'coverage.note3': 'A partir de enero de 2027, los adultos cubiertos por la Expansión de Medicaid tendrán requisitos de trabajo y participación comunitaria. No aplican a niños, personas embarazadas o en posparto, ni a adultos con una discapacidad.',
  'before.title': 'Antes de su primera visita',
  'before.lede': 'La mayoría de las clínicas gratuitas piden que se registre antes de atenderle. Estos pasos le ahorran un viaje en vano.',
  'before.s1.title': 'Llame primero',
  'before.s1.text': 'Los horarios, las reglas y los cupos cambian. Pregunte si aceptan pacientes nuevos y cómo registrarse. Muchas clínicas piden una cita de registro o evaluación antes de la primera visita.',
  'before.s2.title': 'Pregunte a quién atienden',
  'before.s2.text': 'Algunos lugares son solo para personas sin seguro o con ingresos por debajo de cierto nivel. Otros aceptan Medicaid y seguro privado también. Esta lista muestra lo que cada lugar publicó.',
  'before.s3.title': 'Reúna sus papeles',
  'before.s3.text': 'Lleve lo que pida la clínica, por lo general una identificación y prueba de ingresos. Si le falta un documento, llame de todos modos y pregunte qué otra cosa aceptan.',
  'before.s4.title': 'Planee el viaje',
  'before.s4.text': 'Use el botón Cómo llegar en cualquier lugar. Varias clínicas están en rutas de autobús de GRTC, y Capital Area Health Network ofrece transporte a sus pacientes.',
  'before.bring': 'Qué llevar, si lo tiene',
  'before.b1': 'Identificación con foto. Health Brigade acepta identificaciones vencidas de cualquier gobierno',
  'before.b2': 'Prueba de ingresos, como talones de pago recientes o una carta de beneficios',
  'before.b3': 'Su tarjeta de Medicaid, FAMIS o seguro',
  'before.b4': 'Una lista de las medicinas que toma, o los frascos',
  'before.b5': 'El registro de vacunas de los niños, para visitas de niños',
  'before.interp': '¿Necesita intérprete? Pídalo cuando llame. Care-A-Van de Bon Secours, por ejemplo, ofrece intérpretes en más de 150 idiomas.',
  'urgentSec.title': 'Cuando no puede esperar',
  'urgentSec.lede': 'Este directorio no puede dar consejos médicos ni decirle si algo es una emergencia. Si cree que lo es, llame al 911.',
  'urgentSec.l1.when': 'Emergencia que pone la vida en peligro',
  'urgentSec.l1.detail': 'Dolor de pecho, dificultad para respirar, sangrado fuerte, sobredosis',
  'urgentSec.l2.when': 'Crisis de salud mental o pensamientos de suicidio',
  'urgentSec.l2.detail': 'Llame o escriba, las 24 horas. Chat en <a href="https://988lifeline.org/" target="_blank" rel="noopener">988lifeline.org</a>',
  'urgentSec.l3.when': 'Línea de crisis de Richmond (RBHA)',
  'urgentSec.l3.detail': 'Las 24 horas, con equipo móvil de crisis en la ciudad',
  'urgentSec.l4.when': 'Preguntas sobre envenenamiento o sobredosis',
  'urgentSec.l4.detail': 'Poison Help: gratis y confidencial, las 24 horas',
  'urgentSec.l5.when': 'Ayuda para encontrar cualquier servicio',
  'urgentSec.l5.detail': '211 Virginia: gratis y confidencial. Una persona atiende de lunes a viernes, de 9 a.m. a 5 p.m.; la búsqueda en línea funciona a cualquier hora.',
  'urgentSec.law': 'Por ley federal, las salas de emergencia de los hospitales deben evaluar y estabilizar a cualquier persona con una emergencia médica, pueda pagar o no.',
  'footer.about': 'Un directorio comunitario e independiente de atención médica gratis y de bajo costo en Richmond, Virginia. No está afiliado a ninguna clínica, hospital ni agencia del gobierno, y no da consejos médicos.',
  'footer.updated': 'Directorio actualizado el',
  'footer.callAhead': 'Cada lugar muestra cuándo se revisó. La información puede cambiar: siempre llame antes.',
  'footer.onPage': 'En esta página',
  'footer.before': 'Antes de ir',
  'footer.more': 'Más',
  'footer.aboutLink': 'Acerca del directorio y cómo se revisa',
  'footer.benefits': 'Revisar beneficios y ayuda con facturas del hospital',
  'footer.flyers': 'Imprimir un volante para publicar',
  'footer.lab': 'Cómo se prueba el navegador',
  'footer.report': 'Reportar un error',
  'footer.source': 'Código y datos',
  'footer.legal': 'Datos y mosaicos del mapa © colaboradores de OpenStreetMap. Tipografías: Atkinson Hyperlegible Next, del Braille Institute, y Familjen Grotesk.',
  'help.fab': 'Ayuda urgente',
  'help.title': 'Ayuda urgente',
  'help.close': 'Cerrar',
  'help.911': 'Emergencia médica',
  'help.988': 'Crisis de salud mental o de suicidio. Llame o escriba, las 24 horas',
  'help.rbha': 'Línea de crisis de Richmond (RBHA), las 24 horas',
  'help.poison': 'Poison Help, las 24 horas',
  'help.211': 'Ayuda para encontrar cualquier servicio. Una persona atiende de lunes a viernes, de 9 a.m. a 5 p.m.',

  // Rendered by JavaScript
  'cat.medical': 'Consultas médicas',
  'cat.mental': 'Salud mental',
  'cat.dental': 'Dental',
  'cat.rx': 'Medicinas',
  'cat.food': 'Comida',
  'cat.coverage': 'Cobertura médica',
  'catBlurb.medical': 'Chequeos, consultas por enfermedad',
  'catBlurb.mental': 'Consejería, crisis, recuperación',
  'catBlurb.dental': 'Limpiezas, empastes, dolor de muela',
  'catBlurb.rx': 'Medicinas más baratas',
  'catBlurb.food': 'Despensas y comidas',
  'catBlurb.coverage': 'Medicaid y FAMIS',
  'cost.free': 'Gratis',
  'cost.sliding': 'Escala según ingresos',
  'cost.reduced': 'Costo reducido',
  'cost.varies': 'Pregunte el costo',
  'costFilter.any': 'Cualquiera',
  'costFilter.free': 'Gratis',
  'costFilter.low': 'Escala según ingresos o reducido',
  'insFilter.any': 'Cualquiera',
  'insFilter.uninsured': 'No tengo seguro',
  'insFilter.medicaid': 'Tengo Medicaid o FAMIS',
  'insFilter.private': 'Tengo seguro privado',
  'sort.recommended': 'Mejor coincidencia',
  'sort.az': 'Nombre, de la A a la Z',
  'sort.distance': 'Más cerca de mí',
  'accepts.uninsured': 'Sin seguro',
  'accepts.medicaid': 'Medicaid',
  'accepts.private': 'Seguro privado',
  'access.in-person': 'Visita en persona',
  'access.mobile': 'Clínica y unidad móvil',
  'access.phone': 'Llamada, mensaje o chat',
  'access.online': 'En línea, sin visita',
  'access.referral': 'Solo con referido del hospital',
  'chips.all': 'Todos',
  'filters.showing': 'Mostrando:',
  'filters.clearAll': 'Borrar todo',
  'filters.remove': 'Quitar filtro: {label}',
  'filters.saved': 'Lugares guardados',
  'filters.nearest': 'Más cerca de mí',
  'filters.openNow': 'Abiertos ahora',
  'count.all': 'Mostrando los {n} lugares',
  'count.some': 'Mostrando {n} de {total} lugares',
  'card.cost': 'Costo',
  'card.takes': 'Acepta',
  'card.takesUnknown': 'pregunte por el seguro al llamar',
  'card.takesPrefix': 'acepta',
  'card.firstStep': 'Primer paso',
  'card.who': 'Quién puede ir',
  'card.where': 'Dónde',
  'card.hours': 'Horario',
  'card.hoursMany': 'Varía según el lugar. Vea los detalles.',
  'card.call': 'Llamar',
  'card.text': 'Mensaje',
  'card.directions': 'Cómo llegar',
  'card.website': 'Sitio web',
  'card.openWebsite': 'Abrir sitio web',
  'card.details': 'Detalles',
  'card.onMap': 'Ver en el mapa',
  'card.save': 'Guardar {name}',
  'card.unsave': 'Quitar {name} de guardados',
  'card.more': 'y {n} lugar(es) más',
  'card.fromYou': 'de usted',
  'status.open': 'Abierto ahora · hasta {time}',
  'status.closed': 'Cerrado ahora',
  'status.office': 'Oficina abierta · hasta {time} · llame primero',
  'status.always': 'Abierto 24/7',
  'verified.checked': 'Revisado el {date}',
  'verified.unconfirmed': 'No confirmado: llame antes de ir',
  'feature.walkin': 'Sin cita para {kinds}',
  'feature.appt': 'Necesita cita',
  'feature.rides': 'Transporte para pacientes',
  'feature.interp': 'Intérpretes',
  'empty.title': 'Ningún lugar coincide{what}',
  'empty.text': 'Pruebe con menos palabras, como “dentista” o “terapia”, o quite un filtro. 211 Virginia puede buscar cientos de servicios más: llame de lunes a viernes de 9 a.m. a 5 p.m., o use su búsqueda en línea a cualquier hora.',
  'empty.describe': 'Descríbalo con sus palabras',
  'empty.clear': 'Borrar búsqueda y filtros',
  'empty.dial': 'Marcar 211',
  'empty.savedTitle': 'Todavía no hay lugares guardados',
  'empty.savedText': 'Toque la tachuela en cualquier lugar para guardarlo aquí. Los lugares guardados se quedan solo en este aparato.',
  'empty.showAll': 'Ver todos los lugares',
  'toast.saved': 'Guardado: {name}',
  'toast.removed': 'Quitado: {name}',
  'toast.savedVisit': 'Guardado solo durante esta visita: este navegador bloquea el almacenamiento',
  'toast.copied': 'Dirección copiada',
  'toast.copyFail': 'No se pudo copiar la dirección',
  'toast.lang': 'Interfaz en español',
  'toast.noGeo': 'Este navegador no puede compartir su ubicación. Pruebe con su código postal.',
  'toast.sorted': 'Ordenado por distancia. Su ubicación se queda en este navegador.',
  'toast.far': 'Parece que está fuera de Richmond, así que las distancias pueden ser largas.',
  'toast.geoOff': 'La ubicación está apagada para este sitio. Puede buscar por código postal.',
  'toast.geoNone': 'Su ubicación no está disponible ahora. Pruebe con su código postal.',
  'toast.geoSlow': 'Encontrar su ubicación tardó demasiado. Intente de nuevo o busque por código postal.',
  'toast.link': 'Enlace copiado',
  'toast.linkFail': 'No se pudo copiar. Mantenga presionada la barra de direcciones para compartir.',
  'handoff.read': 'Eso parece una frase, así que aquí hay opciones para su situación.',
  'handoff.list': 'Ver la lista',
  'map.loading': 'Cargando el mapa…',
  'map.noScript': 'El mapa no pudo iniciar. Puede que su conexión lo esté bloqueando.',
  'map.noTiles': 'Las imágenes del mapa no cargaron. Puede que no tenga conexión o que su red bloquee los mapas.',
  'map.unavailable': 'El mapa no está disponible ahora',
  'map.stillList': 'Todos los lugares siguen en la lista, con teléfono y cómo llegar.',
  'map.retry': 'Intentar de nuevo',
  'map.useList': 'Usar la lista',
  'map.offNote': 'No están en el mapa porque son en línea, por teléfono, con referido o sin confirmar:',
  'map.near': 'Ver lugares cerca de mí',
  'pin.open': 'Abierto ahora, hasta {time}',
  'pin.closed': 'Cerrado ahora',
  'pin.unknown': 'Sin horario publicado',
  'saved.label': 'Lugares guardados',
  'alert.emergency': 'Algo de lo que escribió puede ser señal de una emergencia. Si puede serlo, llame al 911 ahora. Esta lista no puede decírselo.',
  'alert.call911': 'Llamar al 911',
  'alert.crisis': 'Si está pensando en el suicidio o está en crisis, llame o escriba al 988 ahora. Es gratis, las 24 horas.',
  'alert.call988': 'Llamar al 988',
  'open.none': 'Ninguno abierto ahora',
  'open.when': 'Direcciones abiertas según su horario publicado, hora de Richmond ({day} {time}). Llame primero.',
  'open.count': '{n} direcciones abiertas ahora',
  'open.of': 'de {total} lugares con dirección',
  'limits.caption': 'Límites de ingresos de Medicaid 2026, adultos de 19 a 64 años',
  'limits.sub': 'Ingresos antes de impuestos. Guías vigentes desde el {date}.',
  'limits.people': 'Personas en el hogar',
  'limits.year': 'Por año',
  'limits.month': 'Por mes',
  'limits.source': 'Fuente: {link}. Los hogares más grandes tienen límites más altos.',
  'detail.bar': 'Detalles del lugar',
  'detail.close': 'Cerrar detalles',
  'detail.start': 'Cómo empezar',
  'detail.services': 'Servicios',
  'detail.who': 'Quién puede ir',
  'detail.bring': 'Qué llevar',
  'detail.location': 'Dirección',
  'detail.locations': 'Direcciones',
  'detail.phones': 'Teléfonos',
  'detail.links': 'Más enlaces',
  'detail.sources': 'De dónde viene esta información',
  'detail.save': 'Guardar',
  'detail.saved': 'Guardado',
  'detail.share': 'Compartir',
  'detail.print': 'Imprimir',
  'detail.copy': 'Copiar dirección',
  'detail.main': 'Principal',
  'detail.checkedOn': 'Revisado el {date} con:',
  'detail.notConfirmed': 'No confirmado.',
  'detail.change': 'Los horarios y las reglas pueden cambiar. Llame antes de ir.',
  'detail.report': 'Reportar un error en este lugar',
  'detail.langNote': 'Los datos de este lugar están en inglés por ahora.',
  'hero.mapCaption': '{n} direcciones revisadas de {places} lugares, ubicadas en sus coordenadas reales.',
  'route.places': '{n} lugar(es)',
};

let current = 'en';
const originals = new WeakMap(); // element -> { text, html, attrs } captured from the English page

function fill(str, vars) {
  return vars ? str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`)) : str;
}

/** Translate a key; English is the text passed in, so the page never shows a key. */
export function t(key, english, vars) {
  const s = current === 'es' && Object.prototype.hasOwnProperty.call(ES, key) ? ES[key] : english;
  return fill(s ?? key, vars);
}

export function getLang() {
  return current;
}

/** Read the starting language: URL first, then this browser's last choice. */
export function initialLang(search = '', storage = null) {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (LANGS.includes(fromUrl)) return fromUrl;
  try {
    const saved = storage?.getItem(STORE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch { /* storage blocked */ }
  return 'en';
}

export function setLang(lang, { storage = null, doc = null } = {}) {
  current = LANGS.includes(lang) ? lang : 'en';
  try { storage?.setItem(STORE_KEY, current); } catch { /* storage blocked */ }
  if (doc?.documentElement) doc.documentElement.lang = current;
  return current;
}

/** Swap every marked element in `root` to the current language. */
export function applyStatic(root) {
  if (!root?.querySelectorAll) return;
  const els = root.querySelectorAll('[data-i18n], [data-i18n-html], [data-i18n-attr]');
  for (const el of els) {
    let orig = originals.get(el);
    if (!orig) {
      orig = { text: el.textContent, html: el.innerHTML, attrs: {} };
      for (const pair of (el.dataset.i18nAttr || '').split(',').filter(Boolean)) {
        const [attr] = pair.split('=');
        orig.attrs[attr] = el.getAttribute(attr);
      }
      originals.set(el, orig);
    }
    if (el.dataset.i18n) el.textContent = t(el.dataset.i18n, orig.text);
    if (el.dataset.i18nHtml) el.innerHTML = current === 'es' && ES[el.dataset.i18nHtml] ? ES[el.dataset.i18nHtml] : orig.html;
    for (const pair of (el.dataset.i18nAttr || '').split(',').filter(Boolean)) {
      const [attr, key] = pair.split('=');
      el.setAttribute(attr, t(key, orig.attrs[attr] ?? ''));
    }
  }
}
