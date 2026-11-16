const jwt = require('jsonwebtoken');
const session = require("express-session");

module.exports = {
    isLoggedIn(req, res, next){
        
        if(req.isAuthenticated()){
            return next();      
        }else{
            
            if (req.session && req.session.authToken) {
                try {
                    // Verificar el JWT
                    
                    const decoded = jwt.verify(req.session.authToken, process.env.JWT_SECRET_KEY);
                    req.user = decoded;
                    req.session.user = decoded; // Asegura que se guarde en sesión también
                    res.locals.user = req.user; // Para Handlebars
                    
                    return next();  
                    } catch (err) {
                        console.log("error:" + err);
                    return res.redirect("/logout");
                    }
            }else {
                return res.redirect("/login");
            }
        }
    },
    isNotLoggedIn(req, res, next){
        if(!req.isAuthenticated()){
            return next();      
        }
        return res.redirect("/menu");
    },
    isLoggedInAdm(req, res, next){
        if(req.isAuthenticated()){
            if(req.user.IdPerfilCliente!="--"){
                 return next();      
            }
        }
        return res.redirect("/logout");
    }
};