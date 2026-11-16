const stream = require('stream');
const { drive, auth } = require('@googleapis/drive');
const google = { drive, auth };

module.exports = {

    deleteFile : async (IdFile, GoogleKeyAccountClient) => {
        const service = google.drive({
            version: GoogleKeyAccountClient.version,
            auth: new google.auth.GoogleAuth({
                keyFile: GoogleKeyAccountClient.keyFilePath,
                scopes: GoogleKeyAccountClient.scopes
            })
        });

        
        try {
            const file = await service.files.delete({
                fileId: IdFile,
            });    
        } catch (err) {
            console.log(err);
            return "Error: " +  err;
        }
    },
    uploadFile : async (fileObject, GoogleKeyAccountClient) => {
        console.log('Cargando archivo...');
        const bufferStream = new stream.PassThrough();
        bufferStream.end(fileObject.buffer);

        const {
            data
        } = await google.drive({
            version: GoogleKeyAccountClient.version,
            auth: new google.auth.GoogleAuth({
                keyFile: GoogleKeyAccountClient.keyFilePath,
                scopes: GoogleKeyAccountClient.scopes
            })
        }).files.create({
            media: {
                mimeType: fileObject.mimeType,
                body: bufferStream,
            },
            requestBody: {
                name: fileObject.originalname,
                parents: GoogleKeyAccountClient.parents,
            },
            fields: 'id,name',
        });
        const {
            datPerm
        } = await google.drive({
            version: GoogleKeyAccountClient.version,
            auth: new google.auth.GoogleAuth({
                keyFile: GoogleKeyAccountClient.keyFilePath,
                scopes: [GoogleKeyAccountClient.scopes]
            })
        }).permissions.create({
            fileId: data.id,
            requestBody: {
                role: 'reader',
                type: 'anyone'
            }
        });
        // console.log('permision created: ');
        // console.log(datPerm);
        const result = await google.drive({
            version: GoogleKeyAccountClient.version,
            auth: new google.auth.GoogleAuth({
                keyFile: GoogleKeyAccountClient.keyFilePath,
                scopes: [GoogleKeyAccountClient.scopes]
            })
        }).files.get({
            fileId: data.id,
            fields: 'webViewLink, webContentLink',
        });
        
        // console.log(`Links: Download: ${result.data.webContentLink} View: ${result.data.webViewLink}`);
        // console.log(`Uploaded file ${data.name} ${data.id}`);
        return {
            filename: data.name,
            fileId: data.id,
            ViewLink: result.data.webViewLink,
            DownloadLink : result.data.webContentLink
        };
    },

    createFolder : async (nameFolder, GoogleKeyAccountClient) => {
        console.log('Create Folder...');
        console.log(GoogleKeyAccountClient);
        const service = google.drive({
            version: GoogleKeyAccountClient.version,
            auth: new google.auth.GoogleAuth({
                keyFile: GoogleKeyAccountClient.keyFilePath,
                scopes: GoogleKeyAccountClient.scopes
            })
        });

        const fileMetadata = {
            'name': nameFolder,
            'mimeType': 'application/vnd.google-apps.folder',
            "parents": GoogleKeyAccountClient.parents, // Google Drive folder id
        };
        try {
            const file = await service.files.create({
            resource: fileMetadata,
            fields: 'id',
            });    
            console.log('Folder Id:', file.data.id);
            return file.data.id;
        } catch (err) {
            console.log(err);
            return "Error: " +  err;
        }
    }
}
