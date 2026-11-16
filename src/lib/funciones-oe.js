module.exports = {
    ObtenEquivalenciasINE: function(cve_cobro, documento, tipoDoc ){
    
        let idDocumento = "";
        let pasaporte = "X";
        let greenCard = "X";
        let nss = "X";
        let matriculaConsultar = "X";
        let ife = "X";
        let licencia = "X";

        switch (tipoDoc) {
            case "1":
                idDocumento = "1";
                ife = documento;
                greenCard = documento;
                break;
            case "2":
                idDocumento = "2";
                pasaporte = documento;
                break;
            case "3":
                    idDocumento = "379";
                    matriculaConsultar = documento;
                    break;
            case "4":
                idDocumento = "380";
                matriculaConsultar = documento;
                break;
            case "7":    
                    idDocumento = "5";
                    matriculaConsultar = documento;
                    break;
            default:
                break;
        }


        let  request =  {
            idRemesa: cve_cobro,
            idDocumento: idDocumento,
            pasaporte: pasaporte,
            greenCard: greenCard,
            nss: nss,
            matriculaConsultar: matriculaConsultar,
            ife: ife,
            licencia: licencia
        }
        console.log(request);
        return request;
    }
}