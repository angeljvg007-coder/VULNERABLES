// lib/SftpClient.js

const SftpClient = require('ssh2-sftp-client');

class  FtpClient {

    constructor(credenciales) { 
    this.config = {
    host: credenciales.host,
    port: Number(credenciales.port), 
    username: credenciales.username, 
    password: credenciales.password,

    // Se especifican estos algoritmos explícitamente
    // porque el servidor SFTP utiliza algoritmos SSH
    // antiguos, para evitar errores de handshake.
    algorithms: {
      kex: [
        'diffie-hellman-group14-sha1',
        'diffie-hellman-group-exchange-sha1',
        'diffie-hellman-group1-sha1'
      ]
    }

  };

}

    async obtenerArchivo(rutaRemota) {

        const sftp = new SftpClient();

        try 
        {

                console.log('Conectando al servidor SFTP...');

                console.log("===== DATOS SFTP =====");
                console.log("HOST:", this.config.host);
                console.log("PORT:", this.config.port);
                console.log("USER:", this.config.username);
                console.log("RUTA:", rutaRemota);
                console.log("======================");

                await sftp.connect(this.config);

                console.log('Conexión SFTP establecida');
                console.log('Archivo solicitado:', rutaRemota);
               
                const existe = await sftp.exists(rutaRemota);


                if (!existe) {

                throw new Error(
                    `El archivo no existe en el SFTP`
                );

                }


                let t = Date.now();

                const archivo = await sftp.get(rutaRemota);

                console.log('Tiempo descarga archivo sftp:',  Date.now() - t, 'ms');
                console.log('Archivo obtenido correctamente:', rutaRemota);

                return archivo;

        } catch (error) {

                 console.error('Error obteniendo archivo desde SFTP:', error);

                 throw error;

        } finally {

            try {
                await sftp.end();
                console.log('Conexión SFTP cerrada');
            } catch (error) {
                console.error('Error cerrando conexión SFTP:', error);
            }

        }

    }

}

module.exports =  FtpClient;