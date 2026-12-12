# -*- coding: utf-8 -*-
import os
import re

MD_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "02_LOGUEO_GENERAL_LGG.md"))

with open(MD_PATH, "r", encoding="utf-8") as f:
    text = f.read()

# Buscamos encabezados #### `nombre`
sections = re.split(r'\n(?=#### `)', text)
target_names = ['corrida', 'de', 'a', 'rec_m', 'rqd_m', 'lrf_m', 'small_frag_m', 'perf', 'sum_frags']

for sec in sections:
    first_line = sec.strip().splitlines()[0] if sec.strip() else ""
    for name in target_names:
        if first_line.startswith(f"#### `{name}`"):
            print(f"\n==================================== {name} ====================================")
            lines = sec.strip().splitlines()
            in_new_rules = False
            for line in lines:
                if line.startswith("| `") or "Brechas" in line or "Por verificar" in line or "Considerar nuevas reglas" in line:
                    print(line)
                elif "Considerar nuevas reglas" in line:
                    in_new_rules = True
                elif in_new_rules and line.startswith("|") and ("Aprobado" in line or "Pendiente" in line or "Revisión" in line):
                    print(line)

