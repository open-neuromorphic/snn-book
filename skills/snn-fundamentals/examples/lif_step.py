"""Quickstart: simulate Integrate & Fire (IF) and Leaky Integrate & Fire (LIF)
point neurons on a constant input current -- from scratch, numpy only.

Run:
    python skills/snn-fundamentals/examples/lif_step.py

Expected (deterministic): prints spike counts/rates for both neurons and
saves lif_step.png next to this script. Spikes on the plot = your setup works.
"""
import os

import numpy as np
import matplotlib

matplotlib.use("Agg")  # headless: just save the figure
import matplotlib.pyplot as plt

T = 100          # time steps (dt = 1 step, i.e. 1 ms if time-accurate)
I_CONST = 0.12   # constant input current
V_THR = 1.0      # spike threshold
V_REST = 0.0     # resting / hard-reset voltage
V_DECAY = 0.1    # LIF voltage decay; 0.0 would make LIF == IF


def simulate(v_decay, T=T, i_const=I_CONST, v_thr=V_THR):
    """Discrete-time point neuron with hard reset (the book's convention).

    I[t] = i_const;  V[t] = (1 - v_decay) V[t-1] + I[t];
    S[t] = 1 if V[t] > v_thr;  then V[t] <- V_REST.
    """
    v = V_REST
    mem_trace = np.zeros(T)
    spk = np.zeros(T, dtype=int)
    for t in range(T):
        v = (1.0 - v_decay) * v + i_const
        if v > v_thr:
            spk[t] = 1
            v = V_REST  # hard reset
        mem_trace[t] = v
    return mem_trace, spk


def main():
    for name, decay in [("IF", 0.0), ("LIF", V_DECAY)]:
        _, spk = simulate(decay)
        print(f"{name:>3} neuron (v_decay={decay}): {spk.sum()} spikes in {T} steps "
              f"(rate {spk.sum() / (T * 0.001):.0f} Hz at dt=1ms)")

    fig, axes = plt.subplots(2, 1, figsize=(8, 5), sharex=True)
    for ax, (name, decay) in zip(axes, [("IF", 0.0), ("LIF", V_DECAY)]):
        mem, spk = simulate(decay)
        ax.plot(mem, label="V[t]")
        ax.axhline(V_THR, ls="--", c="gray", label="V_thr")
        ax.plot(np.where(spk)[0], np.full(spk.sum(), V_THR), "rv", label="spike")
        ax.set_title(f"{name} neuron, constant input I={I_CONST}")
        ax.set_ylabel("membrane V")
        ax.legend(loc="upper right")
    axes[-1].set_xlabel("time step (dt = 1 ms)")
    fig.tight_layout()
    out = os.path.join(os.path.dirname(__file__), "lif_step.png")
    fig.savefig(out)
    print(f"plot saved to {out}")


if __name__ == "__main__":
    main()
