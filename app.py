import os
from flask import Flask, request, jsonify, render_template
from sheets_service import get_worksheet

app = Flask(__name__)
app.json.sort_keys = False  # Preservar orden de columnas como en Google Sheets

# ── Libro y hojas ─────────────────────────────────────────────
LIBRO        = "Registro_Muestras"
SHEET_GUIAS  = "guias_dipag"
SHEET_MUESTRAS = "muestras_dipag"
SHEET_ENSAYOS  = "ensayos_dipag"
SHEET_NOM_ENS  = "nombre_ensayos"

def ws(hoja):
    return get_worksheet(LIBRO, hoja)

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
        sheet  = ws(SHEET_GUIAS)
        values = sheet.get_all_values()
        if not values:
            return jsonify({"ok": True, "data": []})
        headers = values[0]
        records = [dict(zip(headers, row)) for row in values[1:] if any(row)]
        # Eliminar columna id preservando el orden del resto
        headers_out = [h for h in headers if h.lower() != "id"]
        records_out = [{h: r.get(h,"") for h in headers_out} for r in records]
        return jsonify({"ok": True, "data": records_out})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  MUESTRAS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/muestras/<guiaconf>", methods=["GET"])
def get_muestras(guiaconf):
    try:
        sheet  = ws(SHEET_MUESTRAS)
        values = sheet.get_all_values()
        if not values:
            return jsonify({"ok": True, "data": []})
        headers = values[0]
        ocultar = {"id","guiaconf","nameobra","rme","ciudadcliente",
                   "codobraconf","paiscliente","depcliente","dircliente",
                   "cliente","proyecto"}
        headers_out = [h for h in headers if h.lower() not in ocultar]
        guia_idx = headers.index("guiaconf") if "guiaconf" in headers else -1
        filtradas = []
        for row in values[1:]:
            if not any(row):
                continue
            r = dict(zip(headers, row))
            if guia_idx >= 0 and str(row[guia_idx]) == str(guiaconf):
                filtradas.append({h: r.get(h,"") for h in headers_out})
        return jsonify({"ok": True, "data": filtradas})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  ENSAYOS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/ensayos", methods=["GET"])
def get_ensayos():
    try:
        muestras_param = request.args.get("muestras", "")
        muestras_list  = [m.strip() for m in muestras_param.split(",") if m.strip()]
        sheet  = ws(SHEET_ENSAYOS)
        values = sheet.get_all_values()
        if not values:
            return jsonify({"ok": True, "data": []})
        headers = values[0]
        id_muestra_idx = headers.index("ID Muestra") if "ID Muestra" in headers else -1
        filtrados = []
        for row in values[1:]:
            if not any(row):
                continue
            if id_muestra_idx >= 0 and str(row[id_muestra_idx]) in muestras_list:
                filtrados.append(dict(zip(headers, row)))
        return jsonify({"ok": True, "data": filtrados})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos", methods=["POST"])
def crear_ensayo():
    try:
        data     = request.json
        muestras = data.get("muestras", [])
        guia     = data.get("guia", "")
        sheet    = ws(SHEET_ENSAYOS)
        next_id  = len(sheet.get_all_values())  # fila 1 = header

        for muestra in muestras:
            sheet.append_row([
                next_id,
                muestra,
                data.get("ensayo", ""),
                data.get("observacion", ""),
                data.get("ref_int", ""),
                data.get("cantidad", 1),
                guia,
                "Ingeniería"
            ])
            next_id += 1

        return jsonify({"ok": True, "creados": len(muestras)}), 201
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos/<int:ensayo_id>", methods=["PUT"])
def actualizar_ensayo(ensayo_id):
    try:
        data    = request.json
        sheet   = ws(SHEET_ENSAYOS)
        records = sheet.get_all_records()

        fila_num = next(
            (i + 2 for i, r in enumerate(records)
             if int(r.get("ID Ensayo", -1)) == ensayo_id),
            None
        )
        if fila_num is None:
            return jsonify({"ok": False, "error": "ID no encontrado"}), 404

        campos = {"ensayo": 3, "observacion": 4, "ref_int": 5, "cantidad": 6, "estado": 8}
        for campo, col in campos.items():
            if campo in data:
                sheet.update_cell(fila_num, col, data[campo])

        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

@app.route("/api/ensayos/estado", methods=["PUT"])
def cambiar_estados():
    try:
        data      = request.json
        ids       = data.get("ids", [])
        nuevo_est = data.get("estado", "")
        sheet     = ws(SHEET_ENSAYOS)
        records   = sheet.get_all_records()

        actualizados = 0
        for i, r in enumerate(records):
            if int(r.get("ID Ensayo", -1)) in ids:
                sheet.update_cell(i + 2, 8, nuevo_est)
                actualizados += 1

        return jsonify({"ok": True, "actualizados": actualizados})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ═══════════════════════════════════════════════════════════════
#  NOMBRE ENSAYOS
# ═══════════════════════════════════════════════════════════════
@app.route("/api/nombre_ensayos", methods=["GET"])
def get_nombre_ensayos():
    try:
        records = ws(SHEET_NOM_ENS).get_all_records()
        return jsonify({"ok": True, "data": records})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
