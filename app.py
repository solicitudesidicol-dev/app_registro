from flask import Flask, request, jsonify, render_template
from sheets_service import get_sheet
from datetime import datetime
import os

app = Flask(__name__)
SHEET_NAME = "Encuestas"  # Cambia por el nombre exacto de tu Google Sheet

# ─── Rutas HTML ───────────────────────────────────────────────
@app.route("/")
def index():
    return render_template("index.html")

# ─── API: Crear respuesta ──────────────────────────────────────
@app.route("/api/respuestas", methods=["POST"])
def crear_respuesta():
    try:
        data = request.json
        sheet = get_sheet(SHEET_NAME)

        # Si la hoja está vacía, agrega encabezados
        if not sheet.get_all_values():
            sheet.append_row(["ID", "Nombre", "Email", "Respuesta", "Fecha"])

        # Genera un ID simple basado en cantidad de filas
        todas = sheet.get_all_values()
        nuevo_id = len(todas)  # Fila 1 = headers, fila 2 = ID 1, etc.

        fila = [
            nuevo_id,
            data.get("nombre", ""),
            data.get("email", ""),
            data.get("respuesta", ""),
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ]
        sheet.append_row(fila)
        return jsonify({"ok": True, "id": nuevo_id}), 201

    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ─── API: Leer todas las respuestas ───────────────────────────
@app.route("/api/respuestas", methods=["GET"])
def leer_respuestas():
    try:
        sheet = get_sheet(SHEET_NAME)
        records = sheet.get_all_records()
        return jsonify({"ok": True, "data": records})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ─── API: Actualizar respuesta por ID ─────────────────────────
@app.route("/api/respuestas/<int:id>", methods=["PUT"])
def actualizar_respuesta(id):
    try:
        data = request.json
        sheet = get_sheet(SHEET_NAME)
        registros = sheet.get_all_records()

        fila_num = None
        for i, r in enumerate(registros):
            if int(r.get("ID", -1)) == id:
                fila_num = i + 2  # +1 por header, +1 por índice base-1
                break

        if fila_num is None:
            return jsonify({"ok": False, "error": "ID no encontrado"}), 404

        # Actualiza solo los campos enviados
        if "nombre" in data:
            sheet.update_cell(fila_num, 2, data["nombre"])
        if "email" in data:
            sheet.update_cell(fila_num, 3, data["email"])
        if "respuesta" in data:
            sheet.update_cell(fila_num, 4, data["respuesta"])

        return jsonify({"ok": True, "mensaje": "Actualizado correctamente"})

    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ─── API: Eliminar respuesta por ID ───────────────────────────
@app.route("/api/respuestas/<int:id>", methods=["DELETE"])
def eliminar_respuesta(id):
    try:
        sheet = get_sheet(SHEET_NAME)
        registros = sheet.get_all_records()

        fila_num = None
        for i, r in enumerate(registros):
            if int(r.get("ID", -1)) == id:
                fila_num = i + 2
                break

        if fila_num is None:
            return jsonify({"ok": False, "error": "ID no encontrado"}), 404

        sheet.delete_rows(fila_num)
        return jsonify({"ok": True, "mensaje": "Eliminado correctamente"})

    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
