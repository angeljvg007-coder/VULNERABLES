const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const morgan = require("morgan");
const { engine: handlebars } = require("express-handlebars");
const {allowInsecurePrototypeAccess} = require('@handlebars/allow-prototype-access');
const Handlebars = require('handlebars');
const hbsHelpers = require('./helpers/helperExtended');
const flash = require("connect-flash");
const session = require("express-session");
const passport = require("passport");
const { env } = require("process");
const sftpRouter = require('./routes/sftp');
//initializacion
const app = express();
require("./lib/passport");


//settings

var port = process.env.PORT || 4002;

app.set("port", port);
// Express 5 usa el parser "simple" por defecto; se conserva el de Express 4 (a[b]=1, a[]=1)
app.set("query parser", "extended");
app.set("views", path.join(__dirname,"views"));

app.engine(".hbs", handlebars({
    defaultLayout:"main",
    layoutsDir: path.join(app.get("views"),"layouts"),
    partialsDir: path.join(app.get("views"),"partials"),
    helpers: hbsHelpers,
    extname:".hbs",
    handlebars: allowInsecurePrototypeAccess(Handlebars)
}));
const sessionTimeoutMinutes = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '10', 10); 
const sessionTimeoutMs = sessionTimeoutMinutes * 60 * 1000;
app.set("view engine",".hbs");
//middlewares
app.use(morgan("dev"));
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    rolling: true, // 🔁 Renueva la expiración con cada petición
    cookie: {
        maxAge: sessionTimeoutMs
    }
}));

// Pasar al frontend desde locals o directamente en la ruta
app.locals.sessionTimeoutMs = sessionTimeoutMs;

app.use(express.urlencoded({extended:false}));
app.use(express.json());
// Express 5 (body-parser 2) deja req.body en undefined si la petición no trae cuerpo; se conserva el {} de Express 4
app.use((req, res, next) => { if (req.body === undefined) req.body = {}; next(); });
app.use(flash());
app.use(passport.initialize());
app.use(passport.session());
app.set('trust proxy', true);

//Global Variables
app.use((req, res, next)=>{
   
    res.locals.success_msg = req.flash("success_msg");
    res.locals.error_msg = req.flash("error_msg");
    res.locals.message = req.flash("message");
    res.locals.alert_message = req.flash("alert_message");
    res.locals.session = req.session;
    if (req.session.user) {
        req.user = req.session.user; // Recuperar usuario de la sesión
    }
    res.locals.user = req.user || null;
    next();
});

// SEO: solo el login "/" y la página pública se indexan; el resto lleva X-Robots-Tag: noindex
app.use(require("./lib/seo").cabeceraRobots);

//Routes,
app.use(require("./routes/publico"));
app.use(require("./routes"));
app.use(require("./routes/authentication"));
app.use(require('./routes/remesas'));
app.use(require('./routes/remesas-pago'));
app.use(require('./routes/remesas-envio'));
app.use(require('./routes/remesas-cancelacion'));
app.use(require('./routes/actividades-vulnerables-envio'));
app.use(require('./routes/actividades-vulnerables-pm')); // 2026-12-08 Osiris Quiroz: DB-0007/0008 Actividades Vulnerables PM
app.use(require('./routes/pld'));
app.use(require('./routes/pld-pm'));
app.use(require('./routes/riesgos'));
app.use(require('./routes/riesgos-pm'));
app.use(require('./routes/catalogos-empresas'));
app.use(require('./routes/ajax-petitions'));
app.use(require('./routes/catalogos-agentes'));
app.use(require('./routes/catalogos-corresponsales'));
app.use(require('./routes/catalogos-sucursales'));
app.use(require('./routes/catalogos-empleados'));
app.use(require('./routes/catalogos-remesadores'));
app.use(require('./routes/operaciones-buzon'));
app.use(require('./routes/miscelaneos'));
app.use(require('./routes/reportes'));
app.use(require('./routes/reportes-pm'));
app.use(require('./routes/operaciones'));
app.use(require('./routes/configuraciones-generales'));
app.use(require('./routes/dashboard'));
app.use(require('./routes/catalogos-persona-moral'));
app.use(require('./routes/operaciones-pm'));
app.use(require('./routes/document-manager'));
app.use(require('./routes/perfiles'));
app.use(require('./routes/perfiles-pm'));
app.use(require('./routes/persona-moral'));
app.use(require('./routes/logs'));
app.use(require('./routes/remesas-pm/remesas'));
app.use(require('./routes/remesas-pm/remesas-pago'));
app.use(require('./routes/remesas-pm/remesas-envio'));
app.use(require('./routes/remesas-pm/remesas-cancelacion'));
app.use('/sftp', sftpRouter);
//Public
app.use(express.static(path.join(__dirname,"public")));

app.use(function(req, res){
    res.status(404).render("not-found.hbs", { title: "Página no encontrada" });
});

// Express 5 entrega aquí los errores de los handlers async (antes tumbaban el proceso).
// El detalle se queda en el log; al cliente no se le envían SQL, rutas ni stack.
app.use(function(err, req, res, next){
    console.error("ERROR %s %s:", req.method, req.originalUrl, err);
    if (res.headersSent) return next(err);
    const status = err.status || err.statusCode || 500;
    const mensaje = status < 500 ? "Solicitud inválida" : "Ocurrió un error al procesar la solicitud";
    res.status(status);
    if (req.xhr || req.is("json") || !req.accepts("html")) return res.json({ error: mensaje });
    res.type("text").send(mensaje);
});
//Starting Server

app.listen(port, "0.0.0.0", function(err) {
// Express 5 pasa al callback el error de listen (p. ej. EADDRINUSE)
if (err) throw err;
console.log(`Servidor escuchando en el puerto ${app.get("port")}`);
});


