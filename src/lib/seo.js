// Configuración para buscadores (SEO).
// Solo dos páginas se indexan: el login en "/" y la página pública del sistema.
// Todo lo demás (pantallas internas, /login, AJAX) sale con X-Robots-Tag: noindex.

const SITE_URL = (process.env.SITE_URL || "https://actividadesvulnerables.tech").replace(/\/+$/, "");
const SITE_NAME = "Actividades Vulnerables";
const LANDING_PATH = "/sistema-pld-actividades-vulnerables";

const DESCRIPCION =
    "Sistema PLD para Actividades Vulnerables: expediente de clientes, " +
    "validación en listas negras (Blacklist), PEPs y personas bloqueadas, " +
    "matriz de riesgo y alertas de prevención de lavado de dinero.";

// Rutas que sí deben aparecer en Google
const RUTAS_INDEXABLES = new Set(["/", LANDING_PATH, "/robots.txt", "/sitemap.xml"]);

const PREGUNTAS = [
    {
        q: "¿Qué son las actividades vulnerables?",
        a: "Son las actividades que enumera el artículo 17 de la Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita (LFPIORPI), como la compraventa de inmuebles, vehículos, joyas y metales preciosos, obras de arte, blindaje, préstamos y donativos, entre otras. Quien las realiza debe identificar a sus clientes, conservar su expediente y presentar avisos cuando la operación supera los umbrales de la ley."
    },
    {
        q: "¿Qué es PLD?",
        a: "PLD significa Prevención de Lavado de Dinero. Es el conjunto de políticas, controles y reportes que una empresa aplica para evitar que sus operaciones se usen con recursos de procedencia ilícita: conocer al cliente, evaluar su riesgo, validarlo en listas y dar seguimiento a operaciones inusuales."
    },
    {
        q: "¿Qué es una Blacklist o lista negra en PLD?",
        a: "Es una lista de personas físicas o morales con las que no se debe operar o que requieren revisión reforzada, por ejemplo listas de sanciones nacionales e internacionales, la Lista de Personas Bloqueadas y las listas de Personas Políticamente Expuestas (PEPs). El sistema consulta estas listas al registrar al cliente y antes de cada operación."
    },
    {
        q: "¿El sistema funciona para personas físicas y morales?",
        a: "Sí. El expediente, la validación en listas negras, la matriz de riesgo y los reportes están disponibles tanto para personas físicas como para personas morales."
    }
];

function jsonLd(obj) {
    // Evita que un "</script>" dentro de los textos cierre la etiqueta
    return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function datosEstructurados() {
    return jsonLd({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": SITE_URL + "/#website",
                "url": SITE_URL + "/",
                "name": SITE_NAME,
                "inLanguage": "es-MX"
            },
            {
                "@type": "SoftwareApplication",
                "name": SITE_NAME,
                "url": SITE_URL + LANDING_PATH,
                "applicationCategory": "BusinessApplication",
                "applicationSubCategory": "Prevención de Lavado de Dinero (PLD)",
                "operatingSystem": "Web",
                "inLanguage": "es-MX",
                "areaServed": { "@type": "Country", "name": "México" },
                "description": DESCRIPCION,
                "keywords": "actividades vulnerables, PLD, prevención de lavado de dinero, blacklist, listas negras, LFPIORPI, PEPs, personas bloqueadas"
            },
            {
                "@type": "FAQPage",
                "mainEntity": PREGUNTAS.map(p => ({
                    "@type": "Question",
                    "name": p.q,
                    "acceptedAnswer": { "@type": "Answer", "text": p.a }
                }))
            }
        ]
    });
}

// Datos para el <head> de cada página pública
function seoPagina(ruta, titulo, descripcion) {
    return {
        title: titulo,
        description: descripcion || DESCRIPCION,
        canonical: SITE_URL + ruta,
        siteName: SITE_NAME,
        image: SITE_URL + "/img/logo.png"
    };
}

// Marca como no indexable todo lo que no sea público
function cabeceraRobots(req, res, next) {
    if (!RUTAS_INDEXABLES.has(req.path)) {
        res.set("X-Robots-Tag", "noindex, nofollow");
    }
    next();
}

function robotsTxt() {
    return [
        "User-agent: *",
        "Disallow: /ConfigClientes/",
        "Disallow: /temp/",
        "Disallow: /sftp",
        "Disallow: /logout",
        "Disallow: /keep-alive",
        "",
        "Sitemap: " + SITE_URL + "/sitemap.xml",
        ""
    ].join("\n");
}

function sitemapXml() {
    const hoy = new Date().toISOString().slice(0, 10);
    const urls = [
        { loc: SITE_URL + LANDING_PATH, priority: "1.0" },
        { loc: SITE_URL + "/", priority: "0.5" }
    ];
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(u =>
            "  <url><loc>" + u.loc + "</loc><lastmod>" + hoy + "</lastmod>" +
            "<changefreq>monthly</changefreq><priority>" + u.priority + "</priority></url>"
        ).join("\n") +
        "\n</urlset>\n";
}

module.exports = {
    SITE_URL,
    SITE_NAME,
    LANDING_PATH,
    DESCRIPCION,
    PREGUNTAS,
    datosEstructurados,
    seoPagina,
    cabeceraRobots,
    robotsTxt,
    sitemapXml
};
