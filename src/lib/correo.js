const nodemailer = require("nodemailer");
const pool = require("../database");

module.exports  = {
    async sendEmail(cod_empresa, asunto, mensaje, destinatarios){
      //** Obtenemos as credenciales de la empresa */
      let emailEmpresa = await pool.query("call usp_obtener_credenciales_email(?)",[cod_empresa]);
      if (emailEmpresa[0][0].code == "99")
      {
        console.log("No hay correo registrado para la empresa");
        return "";
      }  

        let data = {
          usuario : emailEmpresa[0][0].email, // "transferdirecto@compliance-itech.com",
          pwd : emailEmpresa[0][0].password,  // "Tr@nsferD2022",
          host : "smtpout.secureserver.net",
          port : 465
         };

        let transporter = nodemailer.createTransport({
            host: data.host,
            port: data.port,
            secure: true, 
            auth: {
              user: data.usuario, 
              pass: data.pwd, 
            },
            tls: {
              rejectUnauthorized: false
            }
          });

          let info = await transporter.sendMail({
            from: `"Compliance Itech" <${emailEmpresa[0][0].email}>`, // sender address
            to: destinatarios, // list of receivers
            subject: asunto, // Subject line
            text: mensaje, // plain text body
            html: `<b>${mensaje}</b>`, // html body
          });
        
          console.log("Message sent: %s", info.messageId);
    },
    async obtenerEmails(cod_empresa, modulo){
        let params = [
            cod_empresa,
            modulo
        ];
        let resultados = await pool.query("call get_correos_empleado_x_modulo (?,?);",params);
        let r = resultados[0];
        if (r.length == 0){
            console.log("No hay emails registrados");
            return "";
        }

        let emails = r.map(function(obj){ return obj.email}).join(', ');
        console.log(emails);
        
        return emails;
    }
};