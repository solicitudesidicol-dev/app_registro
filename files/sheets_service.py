import os
import json
import gspread
from google.oauth2.service_account import Credentials

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive"
]

def get_sheet(sheet_name: str):
    creds_env = os.environ.get("GOOGLE_CREDS")
    if creds_env:
        creds_info = json.loads(creds_env)
        creds = Credentials.from_service_account_info(creds_info, scopes=SCOPES)
    else:
        creds = Credentials.from_service_account_file("credentials.json", scopes=SCOPES)
    client = gspread.authorize(creds)
    return client.open_by_url(os.environ.get("SHEET_URL", "")).worksheet(sheet_name) \
           if os.environ.get("SHEET_URL") else client.open(sheet_name).sheet1

def get_worksheet(spreadsheet_name: str, worksheet_name: str):
    creds_env = os.environ.get("GOOGLE_CREDS")
    if creds_env:
        creds_info = json.loads(creds_env)
        creds = Credentials.from_service_account_info(creds_info, scopes=SCOPES)
    else:
        creds = Credentials.from_service_account_file("credentials.json", scopes=SCOPES)
    client = gspread.authorize(creds)
    return client.open(spreadsheet_name).worksheet(worksheet_name)
