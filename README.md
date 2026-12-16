# Realista

Realista es una  aplicación web exclusiva para particulares y sin anuncios tradicionales de los portales inmobiliarios. En nuestro sitio  priman los precios realistas y la transparencia del mercado. 

Los usuarios pueden publicar y buscar inmuebles, contactar directamente con el propietario a través de nuestro chat, sin intermediarios. Explorar propiedades por ubicación, visualizarlas en el mapa y sumergirse en sus detalles con fotos y descripciones detalladas. 


 # User Interface 

**_Home Page:_** Esta página permite al usuario hacer una búsqueda, loguearse y registrarse en la aplicación.      

<img width="585" alt="Screenshot 2024-02-27 at 8 45 56 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/6716b6f7-148e-489c-b329-16688083b779">

**_Login:_** El usuario se puede loguear para comenzar a guardar sus inmuebles favoritos, conversar con un propietario y/o publicar sus anuncios. Si el usuario no tiene una cuenta en Realista, puede crearse una cuenta desde el botón que se encuentra aquí.

<img width="585" alt="Screenshot 2024-02-27 at 8 46 43 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/26379e23-0078-4365-b548-442b6ae43ae3">

**_Registro:_** El usuario puede crear una cuenta llenando los campos requeridos, si el usuario no acepta las políticas de privacidad, no podrá crearse una cuenta, las cuales puede acceder directamente desde el link. 

<img width="585" alt="Screenshot 2024-02-27 at 8 50 13 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/8a46f5b7-d33e-4b29-99dc-11b6e5b0b496">

**_Publicar Anuncios:_** Una vez el usuario esté logueado, puede publicar anuncios con descripción específica e incluir fotos del inmueble, igualmente podrá consultar sus anuncios publicados en la página "Mis Anuncios".

<img width="585" alt="Screenshot 2024-02-27 at 9 42 39 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/8e6e1f0e-73bc-4f07-932b-7081965ba078">

**_Anuncios Publicados:_** Se visualizan todos los anuncios publicados y el usuario puede hacer su búsqueda mediante los filtros. 

<img width="585" alt="Screenshot 2024-02-28 at 7 01 33 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/3c5fd82d-244c-43ec-95dc-2b5c046f9f33">

**_Mis Anuncios:_** El usuario puede ver los anuncios que ha publicado.

<img width="585" alt="Screenshot 2024-02-28 at 7 03 58 PM" src="https://github.com/nds-fsd/idealista/assets/70909932/845043ac-bf64-4d74-96fc-554da29741ba">


# Demo 
Puedes hacer un pequeño tour por la aplicación y visitar nuestro video de demostración en nuestro canal de Youtube

https://youtu.be/ZoCQC8MAHoA


# Roadmap
- Dibujar la zona de búsqueda
- Zona de propietario
- Gestion de contratos
- Simulador de hipotecas
- Simulador de tasación
- Analítica
- Responsive
- Portal vacacional
- Integración con el catastro y otras integraciones
- Internacionalización


# Librerías y tecnologías utilizadas

**Cliente:** 

- React
- React hook forms
- React router dom
- JWT decode
- Cloudinary React 
- Claudinary url-gen
- Socket.io Client 
- React micro-animations library
- React icons
- Mui
- @googlemaps/js-api-loader 
- @googlemaps/react-wrapper"
- Bcrypt

**Servidor:** 

- Node
- Express
- Socket.io
- Mongoose
- Mailgun
- Bcrypt
- JsonWebToken


 # Diagrama de entidades
![Realista-DataModel](https://github.com/nds-fsd/idealista/assets/146576217/57cea54e-6a4f-4edb-bc03-dfb33f0eb314)



# Pasos para utilizar el proyecto

### Requisitos previos

Para ejecutar Realista en tu máquina local, debes tener instalado lo siguiente:
- Node.Js
- MongoDB (si quieres utilizar una base de datos local)

### Configuración 

1. Clona el poyecto: 

   ```git clone https://github.com/nds-fsd/idealista.git```

2. Navega a Frontend y Backend del proyecto e instala las dependencias:

Desde carpeta idealista: cd frontend

```npm install```

Desde carpeta idealista: cd backend

```npm install```

3. Configura las siguientes variables en el fichero .env

`MONGO_URL`
`GOOGLE_APIKEY`
`JWT_SECRET`
`JWT_EXPIRES_IN`
`REACT_APP_BACKEND_URL`
`MAILGUN_API_KEY`
`MAILGUN_DOMAIN`


4. En la terminal inicia el proyecto de la siquiente manera:
`npm run dev`

5. Si quieres iniciar el frontend y el backend por separado puedes hacerlo de la siguiente manera:

 **Frontend:**  `npm run start:frontend`
 **Backend:**  `npm run start:backend`

6. Abre tu navegador web y navega a `http://localhost:3000` para ver la aplicación.


# Local demo setup

## Installation

Clone the current repository and install dependencies from the project root:

```bash
git clone https://github.com/fgaletic/realista.git
cd realista
npm install
```

## Local database

For local development, MongoDB Memory Server can be used without installing MongoDB or creating an external account.

Run the following command from the project root in a dedicated terminal:

```bash
node -e "const { MongoMemoryServer } = require('mongodb-memory-server'); MongoMemoryServer.create({ instance: { port: 27017, dbName: 'realista' } }).then(mongo => console.log(mongo.getUri())).catch(console.error)"
```

Keep this terminal running. The database is temporary and its data is lost when the server stops.

## Backend configuration

Set the following environment variables in PowerShell:

```powershell
$env:MONGO_URL = "mongodb://127.0.0.1:27017/realista"
$env:JWT_SECRET = "realista-local-demo-secret"
$env:PORT = "3001"
```

The JWT secret above is for local development only.

## Seed demo data

From the project root, run:

```bash
npm run seed --workspace=backend
```

The seed creates:

- One demo user.
- 20 fictional property listings in Barcelona.
- Properties for sale and rent.
- Illustrative addresses and geographic coordinates.
- Property photographs stored locally.

The seed can be executed repeatedly without duplicating the demo properties. Existing listings are updated using their unique seed identifiers.

## Start the application

Start the backend from the terminal where the backend environment variables are configured:

```bash
npm run dev --workspace=backend
```

Create a frontend/.env file containing:

```env
REACT_APP_BACKEND_URL=http://localhost:3001
WS_URL=http://localhost:3001
```

Start the frontend in a separate terminal:

```bash
npm run dev --workspace=frontend
```

Open http://localhost:3000 in your browser.

## Demo account

- Email: demo@realista.example
- Password: Demo1234

The login form is prefilled with these public demo credentials.

## Demo images and licensing

All property listings are fictional. Images and addresses are illustrative and do not represent actual property offers.

Image credits and license information are available in:

[Demo image attributions](frontend/public/demo/ATTRIBUTIONS.md)

## Known limitations

- Local in-memory database data is not persistent.
- Demo addresses and coordinates may not match exactly.
- Location searches are currently case-sensitive.
- Map functionality requires further work.
- Running without Mailgun credentials requires the optional Mailgun service change (PR #1).


# Authors

- Carla León [https://github.com/clmirabent]
- Filip Galetic [https://github.com/fgaletic]
- Harold Pozo [https://github.com/haroldtpozo]
- Xavi López  [ https://github.com/xlopezmin]
