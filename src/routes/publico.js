// Páginas públicas para buscadores: landing, robots.txt y sitemap.xml
const express = require("express");
const router = express.Router();
const seo = require("../lib/seo");

router.get("/robots.txt", (req, res) => {
    res.type("text/plain").send(seo.robotsTxt());
});

router.get("/sitemap.xml", (req, res) => {
    res.type("application/xml").send(seo.sitemapXml());
});

router.get(seo.LANDING_PATH, (req, res) => {
    res.render("publico/sistema-pld", {
        layout: "publico",
        seo: seo.seoPagina(
            seo.LANDING_PATH,
            "Sistema PLD para Actividades Vulnerables y Blacklist | " + seo.SITE_NAME
        ),
        jsonLd: seo.datosEstructurados(),
        preguntas: seo.PREGUNTAS,
        anio: new Date().getFullYear()
    });
});

module.exports = router;
