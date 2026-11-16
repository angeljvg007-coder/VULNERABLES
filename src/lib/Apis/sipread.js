const axios = require('axios')
const xml2js = require('xml2js')

const consultaListasSIPXmlBody = `<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/">
  <soapenv:Header/>
  <soapenv:Body>
    <tem:{{queryMethod}}>
      <tem:Usuario>{{username}}</tem:Usuario>
      <tem:Contrasena>{{password}}</tem:Contrasena>
      <tem:Nombre>{{name}}</tem:Nombre>
      <tem:ApellidoPaterno>{{firstSurname}}</tem:ApellidoPaterno>
      <tem:ApellidoMaterno>{{secondSurname}}</tem:ApellidoMaterno>
      <tem:RazonSocial>{{businessName}}</tem:RazonSocial>
      <tem:RFC>{{rfc}}</tem:RFC>
      <tem:CURP>{{curp}}</tem:CURP>
      <tem:FechaNacimientoConstitucion>{{birthDate}}</tem:FechaNacimientoConstitucion>
    </tem:{{queryMethod}}>
  </soapenv:Body>
</soapenv:Envelope>`

const consultaListasFechaXmlBody = `<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/">
  <soapenv:Header/>
  <soapenv:Body>
    <tem:ConsultaListasFecha>
      <tem:Usuario>{{username}}</tem:Usuario>
      <tem:Contrasena>{{password}}</tem:Contrasena>
      <tem:fechaini>{{initialDate}}</tem:fechaini>
      <tem:fechafin>{{finalDate}}</tem:fechafin>
    </tem:ConsultaListasFecha>
  </soapenv:Body>
</soapenv:Envelope>`

const evaluateRowResult = (row, messages) => {
  return messages.find(msg => row['a:LogError'].toLowerCase().includes(msg.toLowerCase()))
}

class HandlerSiprelad {
  constructor (username, password) {
    this.__username = username
    this.__password = password
    this.__parser = new xml2js.Parser({ explicitArray: false, explicitRoot: false, ignoreAttrs: true })
    this.__axios = axios.create({
    baseURL: process.env.SIPRELAD_BASE_URL || 'https://listas-siprelad.dyndns.org',
      headers: { 'Content-Type': 'text/xml' }
    })
    this.__errorMessages = ['La contraseña no es válida.', 'El Usuario no existe']
  }

  async consultaListasSIP (params) {
    const xmlString = consultaListasSIPXmlBody
      .replace(/{{queryMethod}}/gi, 'ConsultaListasSIP')
      .replace('{{username}}', this.__username)
      .replace('{{password}}', this.__password)
      .replace('{{name}}', [params.firstName, params.secondName].filter(r => r).join(' '))
      .replace('{{firstSurname}}', params.firstSurname || '')
      .replace('{{secondSurname}}', params.secondSurname || '')
      .replace('{{businessName}}', '')
      .replace('{{rfc}}', params.rfc || '')
      .replace('{{curp}}', '')
      .replace('{{birthDate}}', '')

    const { data } = await this.__axios.post('/WebService/ServicioListasSIP.svc', xmlString, { headers: { Operation: 'ConsultaListasSIP', SOAPAction: 'http://tempuri.org/IServicioListasSIP/ConsultaListasSIP' } })
    const json = await this.__parser.parseStringPromise(data)
    const listasSIP = json['s:Body'].ConsultaListasSIPResponse.ConsultaListasSIPResult['a:ServicioListasSIP.ListasSIP']

    const result = Array.isArray(listasSIP) ? listasSIP : [listasSIP]
    const error = result.find(row => evaluateRowResult(row, this.__errorMessages))

    return {
      result: result.filter(row => !evaluateRowResult(row, this.__errorMessages.concat(['No se encontraron coincidencias.']))),
      error: (error ? error['a:LogError'] : null)
    }
  }

  async consultaListasSIP2 (params) {
    const xmlString = consultaListasSIPXmlBody
      .replace(/{{queryMethod}}/gi, 'ConsultaListasSIP2')
      .replace('{{username}}', this.__username)
      .replace('{{password}}', this.__password)
      .replace('{{name}}', [params.firstName, params.secondName].filter(r => r).join(' '))
      .replace('{{firstSurname}}', params.firstSurname || '')
      .replace('{{secondSurname}}', params.secondSurname || '')
      .replace('{{businessName}}', '')
      .replace('{{rfc}}', params.rfc || '')
      .replace('{{curp}}', '')
      .replace('{{birthDate}}', '')

    const { data } = await this.__axios.post('/WebService/ServicioListasSIP.svc', xmlString, { headers: { Operation: 'ConsultaListasSIP2', SOAPAction: 'http://tempuri.org/IServicioListasSIP/ConsultaListasSIP2' } })
    const json = await this.__parser.parseStringPromise(data)
    const listasSIP = json['s:Body'].ConsultaListasSIP2Response.ConsultaListasSIP2Result['a:ServicioListasSIP.ListasSIP']

    const result = Array.isArray(listasSIP) ? listasSIP : [listasSIP]
    const error = result.find(row => evaluateRowResult(row, this.__errorMessages))

    return {
      result: result.filter(row => !evaluateRowResult(row, this.__errorMessages.concat(['No se encontraron coincidencias.']))),
      error: (error ? error['a:LogError'] : null)
    }
  }

  async consultaListasSIP3 (params) {
    const xmlString = consultaListasSIPXmlBody
      .replace(/{{queryMethod}}/gi, 'ConsultaListasSIP3')
      .replace('{{username}}', this.__username)
      .replace('{{password}}', this.__password)
      .replace('{{name}}', [params.firstName, params.secondName].filter(r => r).join(' '))
      .replace('{{firstSurname}}', params.firstSurname || '')
      .replace('{{secondSurname}}', params.secondSurname || '')
      .replace('{{businessName}}', '')
      .replace('{{rfc}}', params.rfc || '')
      .replace('{{curp}}', params.curp || '')
      .replace('{{birthDate}}', '')

    const { data } = await this.__axios.post('/WebService/ServicioListasSIP.svc', xmlString, { headers: { Operation: 'ConsultaListasSIP3', SOAPAction: 'http://tempuri.org/IServicioListasSIP/ConsultaListasSIP3' } })
    const json = await this.__parser.parseStringPromise(data)
    const listasSIP = json['s:Body'].ConsultaListasSIP3Response.ConsultaListasSIP3Result['a:ServicioListasSIP.ListasSIP']

    const result = Array.isArray(listasSIP) ? listasSIP : [listasSIP]
    const error = result.find(row => evaluateRowResult(row, this.__errorMessages))

    return {
      result: result.filter(row => !evaluateRowResult(row, this.__errorMessages.concat(['No se encontraron coincidencias.']))),
      error: (error ? error['a:LogError'] : null)
    }
  }
  async ConsultaListasExacta (params) {
    const xmlString = consultaListasSIPXmlBody
      .replace(/{{queryMethod}}/gi, 'ConsultaListasExacta')
      .replace('{{username}}', this.__username)
      .replace('{{password}}', this.__password)
      .replace('{{name}}', [params.firstName, params.secondName].filter(r => r).join(' '))
      .replace('{{firstSurname}}', params.firstSurname || '')
      .replace('{{secondSurname}}', params.secondSurname || '')
      .replace('{{businessName}}', params.businessName || '')
      .replace('{{rfc}}', params.rfc || '')
      .replace('{{curp}}', params.curp || '')
      .replace('{{birthDate}}', params.birthDate || '')
    console.log(xmlString);
    const { data } = await this.__axios.post('/WebService/ServicioListasSIP.svc', xmlString, { headers: { Operation: 'ConsultaListasExacta', SOAPAction: 'http://tempuri.org/IServicioListasSIP/ConsultaListasExacta' } })
    const json = await this.__parser.parseStringPromise(data)
    console.log("json:");
    console.log(json);
    const listasSIP = json['s:Body'].ConsultaListasExactaResponse.ConsultaListasExactaResult['a:ServicioListasSIP.ListasSIP']

    const result = Array.isArray(listasSIP) ? listasSIP : [listasSIP]
    const error = result.find(row => evaluateRowResult(row, this.__errorMessages))

    return {
      result: result.filter(row => !evaluateRowResult(row, this.__errorMessages.concat(['No se encontraron coincidencias.']))),
      error: (error ? error['a:LogError'] : null)
    }
  }
  async consultaListasFecha (params) {
    const xmlString = consultaListasFechaXmlBody
      .replace('{{username}}', this.__username)
      .replace('{{password}}', this.__password)
      .replace('{{initialDate}}', params.initialDate || '')
      .replace('{{finalDate}}', params.finalDate || '')

    const { data } = await this.__axios.post('/WebService/ServicioListasSIP.svc', xmlString, { headers: { SOAPAction: 'http://tempuri.org/IServicioListasSIP/ConsultaListasFecha' } })
    const json = await this.__parser.parseStringPromise(data)
    const listasFecha = json['s:Body'].ConsultaListasFechaResponse.ConsultaListasFechaResult['a:ServicioListasSIP.ListasSIP']

    const result = Array.isArray(listasFecha) ? listasFecha : [listasFecha]
    const error = result.find(row => evaluateRowResult(row, this.__errorMessages))

    return {
      result: result.filter(row => !evaluateRowResult(row, this.__errorMessages.concat(['No se encontraron coincidencias.']))),
      error: (error ? error['a:LogError'] : null)
    }
  }
}

module.exports = {HandlerSiprelad}
