# DIPAG Lab System

## Estructura del proyecto
```
dipag_app/
├── app.py
├── sheets_service.py
├── credentials.json     ← NO subir a Git
├── requirements.txt
├── Procfile
└── templates/
    └── index.html
```

## Hojas requeridas en Google Sheets

Todas las hojas deben estar en el **mismo Google Spreadsheet** o cada una en su propio archivo.
Si están en el mismo archivo, ajusta `sheets_service.py` para usar `get_worksheet()`.

### guias_dipag
Columnas: `id, guiaconf, nameobra, rme, ciudadcliente, codobraconf, paiscliente, depcliente, dircliente, cliente, proyecto`

### muestras_dipag
Columnas: `id, guiaconf, campo23, idext, explora, exploranro, muestra, profundidad, material, color, des, loc, cant, empa, origen, especif, obs, informe_id, nameobra, rme, ciudadcliente, codobraconf, paiscliente, depcliente, dircliente, cliente, proyecto`

### ensayos_dipag
Columnas: `ID Ensayo, ID Muestra, Ensayo, Observación, Ref/Int, Cantidad, Guia, Estado`

### nombre_ensayos
Columnas: `default_code, name_template, obseny`

## Configuración si todas las hojas están en UN solo archivo

Cambia `sheets_service.py` → función `get_sheet` para usar:
```python
client.open("NombreDelArchivo").worksheet(sheet_name)
```
Y en `app.py` cambia `get_sheet(SHEET_GUIAS)` por `get_worksheet("NombreArchivo", SHEET_GUIAS)`.

## Correr en local
```bash
pip install -r requirements.txt
python app.py
```

## Deploy en Render
1. Sube a GitHub (sin credentials.json)
2. Crea Web Service en render.com
3. Build: `pip install -r requirements.txt`
4. Start: `gunicorn app:app`
5. Variable de entorno: `GOOGLE_CREDS` = contenido de credentials.json
