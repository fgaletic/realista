
const formData = require ("form-data");
const Mailgun = require("mailgun.js");
const fs = require("fs");
const Handlebars = require("handlebars");
const path = require("path");

let mg = null; //si no hi ha variable guardal com NULL

if (process.env.MAILGUN_API_KEY) { // si existeix funciona igual

const mailgun = new Mailgun(formData);
 mg = mailgun.client({ username: 'api', key: process.env.MAILGUN_API_KEY });
}


exports.sendWelcomeEmail = async (user) => {
    if (!mg) { //sino existeix notifica que es salta el mail y continua
        console.log("email skipped");
        return;
    }

    const DOMAIN = process.env.MAILGUN_DOMAIN;
    const emailData = {
        from:'Realista <mailgun@sandboxad17a001759242bd833b9e4deb78f067.mailgun.org>',
        to: user.email,
        subject: "Bienvenido a Realista"
    };

    try {
    const testEmailTemplate = fs.readFileSync(path.resolve(__dirname,"templates/welcome.handlebars"), "utf-8");
    const template = Handlebars.compile(testEmailTemplate);
    emailData.html= template({user});

    await mg.messages.create(DOMAIN,emailData);
    console.log("Correo enviado con éxito");
    } catch (error) {

        console.log("Error al enviar mail")
        console.error(error)
    }
}
