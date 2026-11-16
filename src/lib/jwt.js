const jwt = require('jsonwebtoken');
const session = require("express-session");
module.exports = {
    generateJwt(user) {
        const SECRET_KEY = process.env.JWT_SECRET_KEY; // Se recomienda almacenar la clave secreta en un archivo .env    
        const { exp, ...payload } = user;
        return jwt.sign(payload, SECRET_KEY, { expiresIn: '1h' });  // Aquí definimos que el JWT expire en 1 hora
    }
};