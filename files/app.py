import os
from flask import Flask, request, jsonify, render_template
from sheets_service import get_sheet

app = Flask(__name__)

# ── Nombres de hojas ──────────────────────────────────────────
SHEET_GUIAS     = "guias_dipag"
SHEET_MUESTRAS  = "muestras_dipag"
SHEET_ENSAYOS   = "ensayos_dipag"
SHEET_NOM_ENS   = "nombre_ensayos"

# ── Frontend ──────────────────────────────────────────────────
@app.route("/")
def index():
    return render_template("index.html")

# ═══════════════════════════════════════════════════════════════
#  GUIAS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/guias", methods=["GET"])
def get_guias():
    try:
        sheet   = get_sheet(SHEET_GUIAS)
        records = sheet.get_all_records()
        # Eliminar columna id
        for r in records:
            r.pop("id", None)
        return jsonify({"ok": True, "data": records})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  MUESTRAS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/muestras/<guiaconf>", methods=["GET"])
def get_muestras(guiaconf):
    try:
        sheet   = get_sheet(SHEET_MUESTRAS)
        records = sheet.get_all_records()

        # Columnas que ya están en sección 1 + id
        ocultar = {"id","guiaconf","nameobra","rme","ciudadcliente",
                   "codobraconf","paiscliente","depcliente","dircliente",
                   "cliente","proyecto"}

        filtradas = []
        for r in records:
            if str(r.get("guiaconf","")) == str(guiaconf):
                fila = {k: v for k, v in r.items() if k not in ocultar}
                filtradas.append(fila)

        return jsonify({"ok": True, "data": filtradas})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  ENSAYOS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/ensayos", methods=["GET"])
def get_ensayos():
    """Filtra ensayos por lista de campo23 (ID Muestra)"""
    try:
        muestras_param = request.args.get("muestras", "")
        muestras_list  = [m.strip() for m in muestras_param.split(",") if m.strip()]

        sheet   = get_sheet(SHEET_ENSAYOS)
        records = sheet.get_all_records()

        filtrados = [r for r in records
                     if str(r.get("ID Muestra","")) in muestras_list]

        return jsonify({"ok": True, "data": filtrados})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos", methods=["POST"])
def crear_ensayo():
    """Crea el mismo ensayo para todas las muestras seleccionadas"""
    try:
        data     = request.json
        muestras = data.get("muestras", [])   # lista de campo23
        guia     = data.get("guia", "")

        sheet = get_sheet(SHEET_ENSAYOS)

        # Genera ID incremental
        todos    = sheet.get_all_values()
        next_id  = len(todos)  # fila 1 = header

        filas_nuevas = []
        for muestra in muestras:
            fila = [
                next_id,
                muestra,                        # ID Muestra
                data.get("ensayo", ""),
                data.get("observacion", ""),
                data.get("ref_int", ""),
                data.get("cantidad", 1),
                guia,
                "Ingeniería"                    # Estado por defecto
            ]
            filas_nuevas.append(fila)
            next_id += 1

        for fila in filas_nuevas:
            sheet.append_row(fila)

        return jsonify({"ok": True, "creados": len(filas_nuevas)}), 201
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos/<int:ensayo_id>", methods=["PUT"])
def actualizar_ensayo(ensayo_id):
    try:
        data    = request.json
        sheet   = get_sheet(SHEET_ENSAYOS)
        records = sheet.get_all_records()

        fila_num = None
        for i, r in enumerate(records):
            if int(r.get("ID Ensayo", -1)) == ensayo_id:
                fila_num = i + 2
                break

        if fila_num is None:
            return jsonify({"ok": False, "error": "ID no encontrado"}), 404

        if "ensayo" in data:
            sheet.update_cell(fila_num, 3, data["ensayo"])
        if "observacion" in data:
            sheet.update_cell(fila_num, 4, data["observacion"])
        if "ref_int" in data:
            sheet.update_cell(fila_num, 5, data["ref_int"])
        if "cantidad" in data:
            sheet.update_cell(fila_num, 6, data["cantidad"])
        if "estado" in data:
            sheet.update_cell(fila_num, 8, data["estado"])

        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos/estado", methods=["PUT"])
def cambiar_estados():
    """Cambia el estado de múltiples ensayos a la vez"""
    try:
        data      = request.json
        ids       = data.get("ids", [])
        nuevo_est = data.get("estado", "")

        sheet   = get_sheet(SHEET_ENSAYOS)
        records = sheet.get_all_records()

        actualizados = 0
        for i, r in enumerate(records):
            if int(r.get("ID Ensayo", -1)) in ids:
                sheet.update_cell(i + 2, 8, nuevo_est)
                actualizados += 1

        return jsonify({"ok": True, "actualizados": actualizados})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  NOMBRE ENSAYOS (catálogo)
# ═══════════════════════════════════════════════════════════════
@app.route("/api/nombre_ensayos", methods=["GET"])
def get_nombre_ensayos():
    try:
        sheet   = get_sheet(SHEET_NOM_ENS)
        records = sheet.get_all_records()
        return jsonify({"ok": True, "data": records})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
