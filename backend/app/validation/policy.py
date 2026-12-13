"""In-memory cached access to logueo_policy.json catalogs and project resolution."""
from __future__ import annotations

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, FrozenSet, Optional, Set, Tuple


POLICY_PATH = Path(__file__).resolve().parent / "specs" / "logueo_policy.json"


@dataclass(frozen=True)
class ProjectLithologyIndex:
    key: str
    label: str
    coverage_codes: FrozenSet[str]
    lito1_set: FrozenSet[str]
    lito2_set: FrozenSet[str]
    lito3_set: FrozenSet[str]
    pairs_l1_l2: FrozenSet[Tuple[str, str]]
    triples: Dict[Tuple[str, str, str], Dict[str, Any]]


@dataclass(frozen=True)
class PolicyCatalogs:
    raw: Dict[str, Any]
    version: str
    projects: Dict[str, ProjectLithologyIndex]
    structures: FrozenSet[str]
    structures_secondary: FrozenSet[str]
    structure_excel_aliases: Dict[str, str]
    strengths: FrozenSet[str]
    strength_scores: Dict[str, int]
    weathering: FrozenSet[str]
    weathering_scores_76: Dict[str, int]
    weathering_scores_89: Dict[str, int]
    roughness: FrozenSet[int]
    roughness_scores_76: Dict[int, int]
    roughness_scores_89: Dict[int, int]
    filling_canonical: Dict[str, str]   # lower -> canonical casing
    filling_secondary_lower: Dict[str, str]
    filling_soft: FrozenSet[str]        # canonical codes clase 1
    filling_hard: FrozenSet[str]        # canonical codes clase 2
    filling_clean: str                  # 'cwf'
    filling_aliases: Dict[str, str]     # descriptive uppercase -> canonical code
    filling_classes: Dict[str, Dict[str, Any]]
    water: FrozenSet[str]
    water_scores_76: Dict[str, int]
    water_scores_89: Dict[str, int]
    forma: FrozenSet[int]
    turno_excel: FrozenSet[str]
    resistance_weathering: Dict[Tuple[str, str], str]
    rugosity_jrc10: Dict[int, FrozenSet[int]]
    rugosity_forma: Dict[int, FrozenSet[int]]
    thresholds: Dict[str, Any]
    rmr: Dict[str, Any]
    field_specs: Dict[str, Dict[str, Dict[str, Any]]]


@lru_cache(maxsize=1)
def get_policy() -> PolicyCatalogs:
    raw = json.loads(POLICY_PATH.read_text(encoding="utf-8"))

    projects: Dict[str, ProjectLithologyIndex] = {}
    for pkey, pdata in raw["projects"].items():
        triples: Dict[Tuple[str, str, str], Dict[str, Any]] = {}
        l1s: Set[str] = set()
        l2s: Set[str] = set()
        l3s: Set[str] = set()
        pairs: Set[Tuple[str, str]] = set()
        for c in pdata["combinations"]:
            t = (c["lito1"], c["lito2"], c["lito3"])
            triples[t] = c
            l1s.add(c["lito1"])
            l2s.add(c["lito2"])
            l3s.add(c["lito3"])
            pairs.add((c["lito1"], c["lito2"]))
        projects[pkey] = ProjectLithologyIndex(
            key=pkey,
            label=pdata["label"],
            coverage_codes=frozenset(pdata.get("coverage_codes", [])),
            lito1_set=frozenset(l1s),
            lito2_set=frozenset(l2s),
            lito3_set=frozenset(l3s),
            pairs_l1_l2=frozenset(pairs),
            triples=triples,
        )

    cats = raw["catalogs"]
    structures = frozenset(cats["structures"].keys())
    excluded_s2 = set(cats.get("structure_secondary_excluded", []))
    structures_sec = frozenset(k for k in structures if k not in excluded_s2)

    filling_canonical: Dict[str, str] = {}
    filling_secondary_lower: Dict[str, str] = {}
    filling_aliases: Dict[str, str] = {}
    filling_soft: Set[str] = set()
    filling_hard: Set[str] = set()
    filling_clean = "cwf"
    sec_excluded_f = set(cats.get("filling_secondary_excluded", []))
    for code, info in cats["filling"].items():
        filling_canonical[code.lower()] = code
        if code not in sec_excluded_f:
            filling_secondary_lower[code.lower()] = code
        for alias in info.get("aliases", []):
            filling_aliases[alias.upper()] = code
        if info["clase"] == 1:
            filling_soft.add(code)
        elif info["clase"] == 2:
            filling_hard.add(code)
        elif info["clase"] == 3:
            filling_clean = code

    compat = raw["compatibility"]
    res_w: Dict[Tuple[str, str], str] = {}
    for res, row in compat["resistance_weathering"].items():
        for w, status in row.items():
            res_w[(res, w)] = status

    return PolicyCatalogs(
        raw=raw,
        version=raw["version"],
        projects=projects,
        structures=structures,
        structures_secondary=structures_sec,
        structure_excel_aliases={k.upper(): v for k, v in cats.get("structure_excel_aliases", {}).items()},
        strengths=frozenset(cats["strengths"].keys()),
        strength_scores={k: int(v["score"]) for k, v in cats["strengths"].items()},
        weathering=frozenset(cats["weathering"].keys()),
        weathering_scores_76={k: int(v["r76"]) for k, v in cats["weathering"].items()},
        weathering_scores_89={k: int(v["r89"]) for k, v in cats["weathering"].items()},
        roughness=frozenset(int(k) for k in cats["roughness"].keys()),
        roughness_scores_76={int(k): int(v["r76"]) for k, v in cats["roughness"].items()},
        roughness_scores_89={int(k): int(v["r89"]) for k, v in cats["roughness"].items()},
        filling_canonical=filling_canonical,
        filling_secondary_lower=filling_secondary_lower,
        filling_soft=frozenset(filling_soft),
        filling_hard=frozenset(filling_hard),
        filling_clean=filling_clean,
        filling_aliases=filling_aliases,
        filling_classes=cats["filling"],
        water=frozenset(cats["water"].keys()),
        water_scores_76={k: int(v["r76"]) for k, v in cats["water"].items()},
        water_scores_89={k: int(v["r89"]) for k, v in cats["water"].items()},
        forma=frozenset(int(k) for k in cats["forma"].keys()),
        turno_excel=frozenset(cats["turno_excel"]),
        resistance_weathering=res_w,
        rugosity_jrc10={int(k): frozenset(int(x) for x in v) for k, v in compat["rugosity_jrc10"].items()},
        rugosity_forma={int(k): frozenset(int(x) for x in v) for k, v in compat["rugosity_forma"].items()},
        thresholds=raw["thresholds"],
        rmr=raw["rmr"],
        field_specs=raw["field_specs"],
    )


def resolve_strict_project_key(proyecto: Optional[str]) -> Optional[str]:
    """Strict catalog project resolution: only Ferrobamba, Chalcobamba, and Charcas are valid."""
    text = str(proyecto or "").strip().lower()
    if text == "ferrobamba":
        return "ferrobamba"
    if text in ("chalcobamba", "charcas"):
        return "chalcobamba"
    return None


def resolve_project_key(proyecto: Optional[str], taladro: Optional[str] = None) -> str:
    """Map project name/taladro prefix cleanly to 'ferrobamba' or 'chalcobamba'."""
    raw = get_policy().raw
    text = str(proyecto or "").strip().lower()
    tal = str(taladro or "").strip().lower()
    for pkey, pdata in raw["projects"].items():
        aliases = [a.lower() for a in pdata.get("aliases", [])]
        if text == pkey or any(a in text for a in aliases):
            return pkey
    for pkey, pdata in raw["projects"].items():
        aliases = [a.lower() for a in pdata.get("aliases", [])]
        if any(tal.startswith(a) for a in aliases):
            return pkey
    return "ferrobamba"


def find_other_project_with_lito(
    policy: PolicyCatalogs, current_key: str, level: int, code: Any
) -> Optional[ProjectLithologyIndex]:
    """Return another project catalog containing `code` at `lito{level}`, if any."""
    set_attr = f"lito{level}_set"
    for pkey, idx in policy.projects.items():
        if pkey != current_key and code in getattr(idx, set_attr):
            return idx
    return None


def find_other_project_with_l1_l2(
    policy: PolicyCatalogs, current_key: str, lito1: str, lito2: str
) -> Optional[ProjectLithologyIndex]:
    """Return another project catalog where `(lito1, lito2)` is a valid cascade pair."""
    pair = (lito1, lito2)
    for pkey, idx in policy.projects.items():
        if pkey != current_key and pair in idx.pairs_l1_l2:
            return idx
    return None


def find_other_project_with_triple(
    policy: PolicyCatalogs, current_key: str, lito1: str, lito2: str, lito3: str
) -> Optional[ProjectLithologyIndex]:
    """Return another project catalog where `(lito1, lito2, lito3)` is valid."""
    triple = (lito1, lito2, lito3)
    for pkey, idx in policy.projects.items():
        if pkey != current_key and triple in idx.triples:
            return idx
    return None
