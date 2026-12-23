"""Quickstart: spike-timing-dependent plasticity (STDP = LTP + LTD).

Run:
    python skills/plasticity/examples/stdp.py

Expected (deterministic): weight increases for pre-before-post pairs and
decreases for post-before-pre pairs; saves the STDP curve as stdp.png
next to this script.
"""
import os

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

A_PLUS, TAU_PLUS = 0.1, 20.0    # LTP: amplitude, time constant [ms]
A_MINUS, TAU_MINUS = 0.1, 20.0  # LTD: amplitude, time constant [ms]


def stdp(delta_t):
    """Weight change for spike-time difference delta_t = t_post - t_pre [ms]."""
    if delta_t > 0:
        return A_PLUS * np.exp(-delta_t / TAU_PLUS)    # LTP: pre before post
    return -A_MINUS * np.exp(delta_t / TAU_MINUS)      # LTD: pre after post


def main():
    dt = np.linspace(-100, 100, 401)
    dw = np.array([stdp(d) for d in dt])
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.plot(dt, dw)
    ax.axvline(0, c="gray", lw=0.8)
    ax.axhline(0, c="gray", lw=0.8)
    ax.set_xlabel("delta t = t_post - t_pre [ms]")
    ax.set_ylabel("delta W")
    ax.set_title("STDP curve (LTP for dt > 0, LTD for dt < 0)")
    fig.tight_layout()
    out = os.path.join(os.path.dirname(__file__), "stdp.png")
    fig.savefig(out)

    w = 0.5
    for label, d in [("pre before post (+5 ms)", 5.0), ("post before pre (-5 ms)", -5.0)]:
        dw = stdp(d)
        print(f"{label}: dW = {dw:+.4f}, weight {w:.4f} -> {w + dw:.4f}")
        w += dw
    print(f"plot saved to {out}")


if __name__ == "__main__":
    main()
