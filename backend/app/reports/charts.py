from __future__ import annotations

import base64
import io
from typing import Any, Dict, List, Tuple

from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from matplotlib.patches import Patch

NAVY = "#173B55"
INK = "#243848"
MUTED = "#586B7A"
GRID = "#E5ECF1"
TEAL_DARK = "#246A73"
TEAL_MID = "#247378"
BLUE_STEEL = "#3B6998"
RUST_ORANGE = "#B5652B"

STRUCT_TYPE_COLORS: Dict[str, str] = {
    "JN": "#247378",
    "RF": "#B5652B",
    "SZ": "#8E5B78",
    "SE": "#9EA6AD",
    "CON": "#4A6FA5",
    "F+10": "#C9A449",
    "F-10": "#D08770",
    "VN": "#6B8E6E",
    "BED": "#7E9A9A",
    "-1": "#CBD5E1",
}
FALLBACK_TYPE_PALETTE = ["#247378", "#B5652B", "#8E5B78", "#4A6FA5", "#C9A449", "#6B8E6E", "#7FA2A2"]


def _color_for_struct(code: str, idx: int = 0) -> str:
    return STRUCT_TYPE_COLORS.get(code.upper(), FALLBACK_TYPE_PALETTE[idx % len(FALLBACK_TYPE_PALETTE)])


def _style_axis(ax: Any) -> None:
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#1E293B")
    ax.spines["bottom"].set_color("#1E293B")
    ax.spines["left"].set_linewidth(1.0)
    ax.spines["bottom"].set_linewidth(1.0)
    ax.tick_params(colors=MUTED, labelsize=8.5, length=3.5, width=0.9)
    ax.set_axisbelow(True)


def _fig_to_png_bytes(fig: Figure, dpi: int = 210) -> bytes:
    buf = io.BytesIO()
    fig.set_dpi(dpi)
    FigureCanvasAgg(fig).print_png(buf)
    return buf.getvalue()


def _fig_to_data_url(png_bytes: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")


def render_figure_1(inputs: Dict[str, Any]) -> bytes:
    """Figura 1: Registros estructurales por profundidad, Dip/Azimuth, FF/1m y Espaciamiento (mm)."""
    max_depth = max(float(inputs.get("max_depth") or 10.0), 1.0)
    runs: List[Dict[str, Any]] = inputs.get("runs") or []
    est_tipo: List[Tuple[str, float]] = inputs.get("est_scatter_tipo") or []
    est_dip: List[Tuple[float, float]] = inputs.get("est_scatter_dip") or []
    est_az: List[Tuple[float, float]] = inputs.get("est_scatter_az") or []
    tipo_order: List[str] = inputs.get("tipo_order") or []

    fig = Figure(figsize=(9.2, 5.05), facecolor="white")
    axes = fig.subplots(1, 5, sharey=True, gridspec_kw={"wspace": 0.14})
    fig.subplots_adjust(left=0.075, right=0.985, top=0.89, bottom=0.115)

    for ax in axes:
        _style_axis(ax)
        ax.grid(axis="y", color=GRID, linestyle="-", linewidth=0.7)
        ax.set_ylim(max_depth, 0.0)

    # Track 1: Tipo de registro
    ax0 = axes[0]
    ax0.set_title("Tipo de registro", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax0.set_ylabel("Profundidad medida (m)", color=INK, fontsize=9.5, labelpad=6)
    if est_tipo and tipo_order:
        x_idx = {t: i for i, t in enumerate(tipo_order)}
        by_type: Dict[str, List[float]] = {t: [] for t in tipo_order}
        for t, d in est_tipo:
            if t in by_type:
                by_type[t].append(d)
        for idx, t in enumerate(tipo_order):
            ys = by_type[t]
            if ys:
                col = _color_for_struct(t, idx)
                ax0.scatter([x_idx[t]] * len(ys), ys, s=13, color=col, alpha=0.88, linewidths=0.3, edgecolors="#1E293B")
        ax0.set_xticks(range(len(tipo_order)))
        ax0.set_xticklabels(tipo_order, rotation=55, ha="right", fontsize=8)
        ax0.set_xlim(-0.7, max(len(tipo_order) - 0.3, 0.7))
    else:
        ax0.set_xticks([])
        ax0.text(0.5, 0.5, "Sin datos", transform=ax0.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    # Track 2: Dip (°)
    ax1 = axes[1]
    ax1.set_title("Dip (°)", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax1.set_xlim(0, 90)
    ax1.set_xticks([0, 45, 90])
    if est_dip:
        ax1.scatter(
            [p[0] for p in est_dip],
            [p[1] for p in est_dip],
            s=11,
            color="#3D8E92",
            edgecolors="#1B5B5E",
            linewidths=0.6,
            alpha=0.82,
        )
    else:
        ax1.text(0.5, 0.5, "Sin Dip\nen rango", transform=ax1.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    # Track 3: Azimuth (°)
    ax2 = axes[2]
    ax2.set_title("Azimuth (°)", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax2.set_xlim(0, 360)
    ax2.set_xticks([0, 180, 360])
    if est_az:
        ax2.scatter(
            [p[0] for p in est_az],
            [p[1] for p in est_az],
            s=11,
            color="#3D8E92",
            edgecolors="#1B5B5E",
            linewidths=0.6,
            alpha=0.82,
        )
    else:
        ax2.text(0.5, 0.5, "Sin Azimuth\nen rango", transform=ax2.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    # Track 4: FF/1m
    ax3 = axes[3]
    ax3.set_title("FF/1m", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    if runs:
        y_mids = [(r["de"] + r["a"]) / 2.0 for r in runs]
        heights = [max(0.05, r["a"] - r["de"]) for r in runs]
        ff_vals = [r["ff_1m"] for r in runs]
        ax3.barh(y_mids, ff_vals, height=heights, color=RUST_ORANGE, edgecolor="none", align="center")
        max_ff = max(ff_vals) if ff_vals else 10.0
        ax3.set_xlim(0, max(max_ff * 1.08, 5.0))
    else:
        ax3.set_xlim(0, 10)

    # Track 5: Espaciamiento (mm)
    ax4 = axes[4]
    ax4.set_title("Espaciamiento\n(mm)", color=NAVY, fontsize=10.5, fontweight="bold", pad=6)
    if runs:
        y_mids = [(r["de"] + r["a"]) / 2.0 for r in runs]
        heights = [max(0.05, r["a"] - r["de"]) for r in runs]
        sp_vals = [r["spacing_mm"] for r in runs]
        ax4.barh(y_mids, sp_vals, height=heights, color=NAVY, edgecolor="none", align="center")
        max_sp = max(sp_vals) if sp_vals else 1000.0
        ax4.set_xlim(0, max(max_sp * 1.06, 200.0))
    else:
        ax4.set_xlim(0, 1000)

    return _fig_to_png_bytes(fig, dpi=220)


def render_figure_2(inputs: Dict[str, Any]) -> bytes:
    """Figura 2: Distribución angular Dip-Azimuth (izquierda) e Intemperismo estructural (derecha)."""
    pairs: List[Dict[str, Any]] = inputs.get("dip_az_pairs") or []
    w_counts: List[Tuple[str, int]] = inputs.get("weathering_counts") or []

    fig = Figure(figsize=(9.3, 2.7), facecolor="white")
    ax_left, ax_right = fig.subplots(1, 2, gridspec_kw={"width_ratios": [1.45, 1.0], "wspace": 0.24})
    fig.subplots_adjust(left=0.065, right=0.975, top=0.86, bottom=0.19)

    # Izquierda: Dip vs Azimuth
    _style_axis(ax_left)
    ax_left.set_title("Distribución angular registrada", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax_left.set_xlabel("Azimuth (°)", color=INK, fontsize=9)
    ax_left.set_ylabel("Dip (°)", color=INK, fontsize=9)
    ax_left.set_xlim(0, 360)
    ax_left.set_ylim(0, 90)
    ax_left.set_xticks([0, 90, 180, 270, 360])
    ax_left.set_yticks([0, 20, 40, 60, 80])
    ax_left.grid(color=GRID, linestyle="-", linewidth=0.7)

    if pairs:
        grouped: Dict[str, List[Tuple[float, float]]] = {}
        for p in pairs:
            grouped.setdefault(str(p["tipo"]), []).append((float(p["azimuth"]), float(p["dip"])))
        sorted_groups = sorted(grouped.items(), key=lambda kv: -len(kv[1]))
        for idx, (tipo, pts) in enumerate(sorted_groups):
            col = _color_for_struct(tipo, idx)
            ax_left.scatter(
                [pt[0] for pt in pts],
                [pt[1] for pt in pts],
                s=17,
                color=col,
                edgecolors="#1E293B",
                linewidths=0.45,
                alpha=0.82,
                label=f"{tipo} ({len(pts)})",
            )
        ax_left.legend(
            loc="upper right",
            ncol=2 if len(sorted_groups) > 2 else 1,
            frameon=False,
            fontsize=7.8,
            handletextpad=0.3,
            columnspacing=0.9,
        )
    else:
        ax_left.text(0.5, 0.5, "Sin pares Dip–Azimuth válidos en rango", transform=ax_left.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    # Derecha: Intemperismo estructural
    _style_axis(ax_right)
    ax_right.set_title("Intemperismo estructural", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax_right.set_xlabel("Registros", color=INK, fontsize=9)
    if w_counts:
        top_w = w_counts[:8]
        labels = [k for k, _ in top_w][::-1]
        vals = [v for _, v in top_w][::-1]
        y_pos = list(range(len(labels)))
        ax_right.barh(y_pos, vals, color=TEAL_MID, height=0.68)
        ax_right.set_yticks(y_pos)
        ax_right.set_yticklabels(labels, fontsize=8.5, color=MUTED)
        max_v = max(vals) if vals else 10
        ax_right.set_xlim(0, max(max_v * 1.22, 5))
        for y, val in zip(y_pos, vals):
            ax_right.text(val + max(max_v * 0.025, 0.2), y, str(val), va="center", ha="left", color=INK, fontsize=8.5)
    else:
        ax_right.set_yticks([])
        ax_right.text(0.5, 0.5, "Sin registros", transform=ax_right.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    return _fig_to_png_bytes(fig, dpi=210)


def render_figure_3(inputs: Dict[str, Any]) -> bytes:
    """Figura 3: Perfil LGG (Lito 1, Rec %, RQD %, FF/1m y RMR 76/89)."""
    max_depth = max(float(inputs.get("max_depth") or 10.0), 1.0)
    runs: List[Dict[str, Any]] = inputs.get("runs") or []
    lito_colors: Dict[str, str] = inputs.get("lito_colors") or {}

    fig = Figure(figsize=(9.0, 5.5), facecolor="white")
    axes = fig.subplots(
        1,
        5,
        sharey=True,
        gridspec_kw={"width_ratios": [0.85, 1.15, 1.15, 1.15, 1.45], "wspace": 0.14},
    )
    fig.subplots_adjust(left=0.075, right=0.985, top=0.92, bottom=0.145)

    for ax in axes:
        _style_axis(ax)
        ax.grid(axis="y", color=GRID, linestyle="-", linewidth=0.7)
        ax.set_ylim(max_depth, 0.0)

    y_mids = [(r["de"] + r["a"]) / 2.0 for r in runs]
    heights = [max(0.05, r["a"] - r["de"]) for r in runs]

    # Track 1: Litología principal
    ax0 = axes[0]
    ax0.set_title("Lito 1", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax0.set_ylabel("Profundidad medida (m)", color=INK, fontsize=9.5, labelpad=6)
    ax0.set_xlim(0, 1)
    ax0.set_xticks([])
    seen_litos: List[str] = []
    if runs:
        for r, ym, h in zip(runs, y_mids, heights):
            code = str(r.get("lito1") or "-1")
            col = lito_colors.get(code, "#CBD5E1")
            ax0.barh(ym, 1.0, height=h, color=col, edgecolor="none", align="center")
            if code != "-1" and code not in seen_litos:
                seen_litos.append(code)
    else:
        ax0.text(0.5, 0.5, "Sin datos", transform=ax0.transAxes, ha="center", va="center", color=MUTED, fontsize=8.5)

    # Track 2: Rec. (%)
    ax1 = axes[1]
    ax1.set_title("Rec. (%)", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax1.set_xlim(0, 100)
    ax1.set_xticks([0, 50, 100])
    if runs:
        ax1.barh(y_mids, [r["rec_pct"] for r in runs], height=heights, color=TEAL_DARK, edgecolor="none", align="center")

    # Track 3: RQD (%)
    ax2 = axes[2]
    ax2.set_title("RQD (%)", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax2.set_xlim(0, 100)
    ax2.set_xticks([0, 50, 100])
    if runs:
        ax2.barh(y_mids, [r["rqd_pct"] for r in runs], height=heights, color=BLUE_STEEL, edgecolor="none", align="center")

    # Track 4: FF/1m
    ax3 = axes[3]
    ax3.set_title("FF/1m", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    if runs:
        ff_vals = [r["ff_1m"] for r in runs]
        ax3.barh(y_mids, ff_vals, height=heights, color=RUST_ORANGE, edgecolor="none", align="center")
        ax3.set_xlim(0, max(max(ff_vals) * 1.08, 5.0))
    else:
        ax3.set_xlim(0, 10)

    # Track 5: RMR 1976 / 1989
    ax4 = axes[4]
    ax4.set_title("RMR", color=NAVY, fontsize=10.5, fontweight="bold", pad=8)
    ax4.set_xlim(0, 100)
    ax4.set_xticks([0, 20, 40, 60, 80, 100])
    ax4.axvline(40, color="#64748B", linestyle="--", linewidth=0.9, alpha=0.85)
    has_76 = False
    has_89 = False
    for r in runs:
        if r.get("rmr89") is not None:
            has_89 = True
            ax4.plot([r["rmr89"], r["rmr89"]], [r["de"], r["a"]], color=NAVY, linewidth=2.0)
        if r.get("rmr76") is not None:
            has_76 = True
            ax4.plot([r["rmr76"], r["rmr76"]], [r["de"], r["a"]], color=RUST_ORANGE, linewidth=2.0)

    rmr_handles = []
    if has_89 or not runs:
        rmr_handles.append(Patch(facecolor=NAVY, label="1989"))
    if has_76 or not runs:
        rmr_handles.append(Patch(facecolor=RUST_ORANGE, label="1976"))
    if rmr_handles:
        ax4.legend(handles=rmr_handles, loc="lower right", frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.5)

    if seen_litos:
        lito_handles = [Patch(facecolor=lito_colors.get(c, "#CBD5E1"), label=c) for c in seen_litos]
        fig.legend(
            handles=lito_handles,
            loc="lower center",
            bbox_to_anchor=(0.52, 0.015),
            ncol=min(8, len(lito_handles)),
            frameon=False,
            fontsize=8.2,
            handlelength=1.8,
            columnspacing=1.2,
        )

    return _fig_to_png_bytes(fig, dpi=210)


def render_figure_4(inputs: Dict[str, Any]) -> bytes:
    """Figura 4: Comparación de longitudes por calidad de roca RMR 1976 vs RMR 1989."""
    q_rows: List[Dict[str, Any]] = inputs.get("rmr_quality_rows") or []

    fig = Figure(figsize=(8.8, 2.75), facecolor="white")
    ax = fig.subplots(1, 1)
    fig.subplots_adjust(left=0.075, right=0.985, top=0.92, bottom=0.16)
    _style_axis(ax)
    ax.grid(axis="y", color=GRID, linestyle="-", linewidth=0.7)

    labels = [r["calidad"] for r in q_rows]
    v76 = [float(r["rmr76_m"]) for r in q_rows]
    v89 = [float(r["rmr89_m"]) for r in q_rows]
    x = list(range(len(labels)))
    width = 0.36

    ax.bar([i - width / 2 for i in x], v76, width=width, color=RUST_ORANGE, label="RMR 1976")
    ax.bar([i + width / 2 for i in x], v89, width=width, color=NAVY, label="RMR 1989")

    ax.set_ylabel("Longitud (m)", color=INK, fontsize=9.5)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=9, color=MUTED)
    max_y = max(v76 + v89 + [10.0])
    ax.set_ylim(0, max_y * 1.16)
    ax.legend(loc="upper left", ncol=2, frameon=False, fontsize=9)

    return _fig_to_png_bytes(fig, dpi=200)


def render_all_report_figures(report_data: Dict[str, Any]) -> Dict[str, bytes]:
    inputs = report_data.get("_chart_inputs") or {}
    return {
        "fig1": render_figure_1(inputs),
        "fig2": render_figure_2(inputs),
        "fig3": render_figure_3(inputs),
        "fig4": render_figure_4(inputs),
    }


def figures_to_data_urls(figures: Dict[str, bytes]) -> Dict[str, str]:
    return {key: _fig_to_data_url(raw) for key, raw in figures.items()}
