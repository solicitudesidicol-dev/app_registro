import os
import json
import gspread
from google.oauth2.service_account import Credentials

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive"
]

def get_sheet(sheet_name: str):
    """
    En local: lee credentials.json del disco.
    En Render: lee la variable de entorno GOOGLE_CREDS (contenido JSON).
    """
    creds_env = os.environ.get("GOOGLE_CREDS")

    if creds_env:
        # Render: carga desde variable de entorno
        creds_info = json.loads(creds_env)
        creds = Credentials.from_service_account_info(creds_info, scopes=SCOPES)
    else:
        # Local: carga desde archivo
        creds = Credentials.from_service_account_file("credentials.json", scopes=SCOPES)

    client = gspread.authorize(creds)
    return client.open(sheet_name).sheet1
