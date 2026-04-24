# Sistema de Encuestas — Flask + Google Sheets

## Estructura del proyecto
```
survey_app/
├── app.py               ← Backend Flask (rutas API)
├── sheets_service.py    ← Conexión a Google Sheets
├── credentials.json     ← TU archivo de credenciales (NO subir a Git)
├── requirements.txt
└── templates/
    └── index.html       ← Frontend CRUD
```

---

## Paso 1 — Instalar dependencias
```bash
pip install -r requirements.txt
```

---

## Paso 2 — Configurar Google Cloud (100% gratis, sin tarjeta)

1. Ve a https://console.cloud.google.com
2. Crea un proyecto nuevo (botón "Nuevo proyecto")
3. En el menú lateral ve a **APIs y servicios → Biblioteca**
4. Busca y habilita **Google Sheets API**
5. Busca y habilita **Google Drive API**
6. Ve a **APIs y servicios → Credenciales**
7. Haz clic en **+ Crear credenciales → Cuenta de servicio**
8. Dale un nombre, haz clic en "Crear y continuar", luego "Listo"
9. En la lista de cuentas de servicio, haz clic en la que creaste
10. Ve a la pestaña **Claves → Agregar clave → Crear clave nueva → JSON**
11. Se descargará un archivo JSON. Renómbralo como **credentials.json**
    y cópialo a la raíz de este proyecto.

> El email de la cuenta de servicio tiene el formato:
> nombre@tu-proyecto.iam.gserviceaccount.com

---

## Paso 3 — Crear y compartir el Google Sheet

1. Ve a https://sheets.google.com y crea una hoja nueva
2. Nómbrala exactamente **Encuestas** (o cambia SHEET_NAME en app.py)
3. Haz clic en **Compartir** (arriba a la derecha)
4. Pega el email de la cuenta de servicio del paso anterior
5. Dale permiso de **Editor**
6. Guarda

---

## Paso 4 — Correr el servidor
```bash
python app.py
```
Abre tu navegador en: http://localhost:5000

---

## Endpoints de la API

| Método | URL                     | Acción              |
|--------|-------------------------|---------------------|
| POST   | /api/respuestas         | Crear respuesta      |
| GET    | /api/respuestas         | Listar respuestas    |
| PUT    | /api/respuestas/<id>    | Actualizar por ID    |
| DELETE | /api/respuestas/<id>    | Eliminar por ID      |

---

## Despliegue gratuito

### Opción A — Render (recomendado)
1. Sube el proyecto a GitHub (sin credentials.json — añádelo a .gitignore)
2. Ve a https://render.com y crea un Web Service
3. Conecta tu repo
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app`
6. En "Environment Variables", añade GOOGLE_CREDS con el contenido JSON
   y ajusta sheets_service.py para leer de esa variable de entorno.

### Opción B — PythonAnywhere (más simple)
1. Regístrate en https://www.pythonanywhere.com (plan gratuito)
2. Sube los archivos por el panel web (incluido credentials.json)
3. Configura el Web App apuntando a app.py

---

## Seguridad
- Agrega `credentials.json` a tu `.gitignore`
- Nunca subas las credenciales a GitHub
