"""Deterministic numeric parsing and symmetric half-up rounding shared across all layers."""
from __future__ import annotations

import math
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any, Optional, Tuple

from app.validation.contracts import FieldStatus, PreparedField


NULL_TEXT_TOKENS = frozenset({"NONE", "NULL", "NAN", "N/A", "UNDEFINED"})


def round_half_up(val: float | int | Decimal | None, decimals: int = 0) -> int | float:
    """
    Symmetric half-up rounding matching Excel ROUND(x, decimals).
    Eliminates Python's round-half-to-even bias and floating binary noise.
    """
    if val is None:
        return 0
    if isinstance(val, Decimal):
        d = val
    else:
        f = float(val)
        if not math.isfinite(f):
            return 0
        d = Decimal(str(round(f, 10)))
    if decimals == 0:
        return int(d.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    quant = Decimal("10") ** (-decimals)
    return float(d.quantize(quant, rounding=ROUND_HALF_UP))


def count_decimals_raw(raw: Any) -> Optional[int]:
    """Return number of fractional digits written in raw scalar/string, or None if not parseable."""
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, int):
        return 0
    if isinstance(raw, float):
        if not math.isfinite(raw):
            return None
        s = format(raw, "f").rstrip("0").rstrip(".")
    else:
        s = str(raw).strip()
    if not s:
        return None
    try:
        d = Decimal(s).normalize()
    except InvalidOperation:
        return None
    exp = d.as_tuple().exponent
    if isinstance(exp, int):
        return max(0, -exp)
    return 0


def parse_numeric_field(raw: Any, *, allow_null_literals_as_empty: bool = False) -> PreparedField:
    """
    Parse a raw cell/payload value into an explicit 4-state PreparedField:
      - EMPTY: None, empty/whitespace string, float NaN (or optional null literals).
      - NO_DATA: exact -1 marker (-1, '-1', -1.0, '-1.00').
      - INVALID: booleans, non-finite floats, non-numeric strings ('abc', '12;3', '-').
      - VALID: finite numeric value (stored as float).
    """
    if raw is None:
        return PreparedField(raw=raw, status=FieldStatus.EMPTY, value=None)

    if isinstance(raw, bool):
        return PreparedField(raw=raw, status=FieldStatus.INVALID, value=None)

    if isinstance(raw, (int, float)):
        f = float(raw)
        if math.isnan(f):
            return PreparedField(raw=raw, status=FieldStatus.EMPTY, value=None)
        if not math.isfinite(f):
            return PreparedField(raw=raw, status=FieldStatus.INVALID, value=None)
        if abs(f + 1.0) < 1e-9:
            return PreparedField(raw=raw, status=FieldStatus.NO_DATA, value=-1.0)
        return PreparedField(raw=raw, status=FieldStatus.VALID, value=f)

    text = str(raw).strip()
    if text == "":
        return PreparedField(raw="", status=FieldStatus.EMPTY, value=None)

    if allow_null_literals_as_empty and text.upper() in NULL_TEXT_TOKENS:
        return PreparedField(raw=raw, status=FieldStatus.EMPTY, value=None)

    # Reject locale/malformed separators like ';', ',', spaces inside numbers, or Inf/NaN tokens
    if any(ch in text for ch in (",", ";", " ")) or text.upper() in {"NAN", "INF", "+INF", "-INF", "INFINITY"}:
        return PreparedField(raw=raw, status=FieldStatus.INVALID, value=None)

    try:
        dec = Decimal(text)
    except InvalidOperation:
        return PreparedField(raw=raw, status=FieldStatus.INVALID, value=None)

    if not dec.is_finite():
        return PreparedField(raw=raw, status=FieldStatus.INVALID, value=None)

    f = float(dec)
    if abs(f + 1.0) < 1e-9:
        return PreparedField(raw=raw, status=FieldStatus.NO_DATA, value=-1.0)
    return PreparedField(raw=raw, status=FieldStatus.VALID, value=f)


def parse_integer_field(raw: Any, *, allow_null_literals_as_empty: bool = False) -> PreparedField:
    """
    Parse an integer field strictly (accepts '4' and '4.0', rejects '4.5').
    """
    pf = parse_numeric_field(raw, allow_null_literals_as_empty=allow_null_literals_as_empty)
    if pf.status == FieldStatus.NO_DATA:
        return PreparedField(raw=pf.raw, status=FieldStatus.NO_DATA, value=-1)
    if pf.status != FieldStatus.VALID:
        return pf
    f = float(pf.value)
    if not f.is_integer():
        return PreparedField(raw=pf.raw, status=FieldStatus.INVALID, value=None)
    return PreparedField(raw=pf.raw, status=FieldStatus.VALID, value=int(round(f)))


def parse_text_field(
    raw: Any,
    *,
    uppercase: bool = False,
    collapse_newlines: bool = False,
    treat_null_literals_as_empty: bool = True,
) -> PreparedField:
    """Normalize string field cleanly while distinguishing '' vs '-1'."""
    if raw is None:
        return PreparedField(raw=raw, status=FieldStatus.EMPTY, value="")
    if isinstance(raw, float) and math.isnan(raw):
        return PreparedField(raw=raw, status=FieldStatus.EMPTY, value="")

    text = str(raw).strip()
    if collapse_newlines:
        text = " ".join(text.replace("\r\n", "\n").split("\n")).strip()

    if text == "":
        return PreparedField(raw="", status=FieldStatus.EMPTY, value="")

    if treat_null_literals_as_empty and text.upper() in NULL_TEXT_TOKENS:
        return PreparedField(raw=raw, status=FieldStatus.EMPTY, value="")

    # Detect exact numeric -1 representations ('-1', '-1.0', -1, -1.0)
    if text in {"-1", "-1.0", "-1.00"}:
        return PreparedField(raw=raw, status=FieldStatus.NO_DATA, value="-1")

    norm = text.upper() if uppercase else text
    return PreparedField(raw=raw, status=FieldStatus.VALID, value=norm)


def is_blank_or_no_info(raw: Any) -> bool:
    """Return True if raw value is blank, NaN, null-literal, or exact -1 sentinel."""
    return parse_text_field(raw).status in (FieldStatus.EMPTY, FieldStatus.NO_DATA)


def is_strict_integer(val: float) -> bool:
    return math.isfinite(val) and float(val).is_integer()


def to_approx_eq(a: float, b: float, tol: float = 1e-6) -> bool:
    return abs(a - b) <= tol
