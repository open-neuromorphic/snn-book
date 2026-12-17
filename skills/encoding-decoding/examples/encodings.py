"""Quickstart: encode a signed signal with two-neuron rate encoding, compute
TTFS latencies, and decode a spike train with a spike trace -- numpy only.

Run:
    python skills/encoding-decoding/examples/encodings.py

Expected (deterministic): prints spike counts for the e=+1 / e=-1 neurons
(both halves of the sine encoded), TTFS latencies decreasing with input, and
saves encodings.png next to this script.
"""
import os

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

T = 200
V_THR = 1.0


def if_neuron(j):
    """IF neuron encoding: V[t] = V[t-1] + J[t]; spike if V > V_thr; V clamped >= 0; hard reset."""
    v = 0.0
    spk = np.zeros(len(j), dtype=int)
    for t, jt in enumerate(j):
        v = max(v + jt, 0.0)  # V constrained >= 0 (book convention)
        if v > V_THR:
            spk[t] = 1
            v = 0.0
    return spk


def ttfs_latency(x, tau=100.0, theta=0.1):
    """Linear TTFS map: l = tau (1 - x) for x > theta -- larger input, shorter
    delay; inputs <= theta never spike (infinite delay). Logarithmic variant:
    l = tau * log(x / (x - theta))."""
    if x <= theta:
        return np.inf
    return tau * (1.0 - x)


def spike_trace(s, alpha):
    """Synaptic filtering: z[t] = alpha z[t-1] + (1 - alpha) S[t]."""
    z = np.zeros(len(s))
    for t in range(1, len(s)):
        z[t] = alpha * z[t - 1] + (1.0 - alpha) * s[t]
    return z


def main():
    t = np.linspace(0, 2 * np.pi, T)
    x = np.sin(t)
    spk_pos = if_neuron(+1.0 * x)  # e = +1 encodes the positive half
    spk_neg = if_neuron(-1.0 * x)  # e = -1 encodes the negative half
    print(f"two-neuron encoding of sin: {spk_pos.sum()} spikes (e=+1, positive half), "
          f"{spk_neg.sum()} spikes (e=-1, negative half)")

    inputs = [0.2, 0.5, 0.9]
    lats = [ttfs_latency(v) for v in inputs]
    print("TTFS latencies: " + ", ".join(f"I={v} -> {l:.0f} steps" for v, l in zip(inputs, lats)))

    alpha = np.exp(-0.001 / 0.02)  # dt = 1 ms, synaptic time constant tau_z = 20 ms
    z = spike_trace(spk_pos, alpha)
    print(f"rate decode of e=+1 neuron over {T} steps: {spk_pos.sum() / T:.3f} spikes/step")

    fig, axes = plt.subplots(3, 1, figsize=(8, 6), sharex=True)
    axes[0].plot(t, x)
    axes[0].set_ylabel("input x[t]")
    axes[0].set_title("sine encoded with two neurons (e=+1 / e=-1) + TTFS")
    for s, lab, c in [(spk_pos, "e=+1", "tab:blue"), (spk_neg, "e=-1", "tab:red")]:
        axes[1].plot(np.where(s)[0], np.full(s.sum(), 1 if c == "tab:blue" else 0),
                     "|", color=c, label=lab, markersize=12)
    axes[1].set_yticks([0, 1])
    axes[1].set_yticklabels(["e=-1", "e=+1"])
    axes[1].set_ylabel("spikes")
    axes[1].legend(loc="upper right")
    axes[2].plot(t, z)
    axes[2].set_ylabel("spike trace z[t]")
    axes[2].set_xlabel("time step")
    fig.tight_layout()
    out = os.path.join(os.path.dirname(__file__), "encodings.png")
    fig.savefig(out)
    print(f"plot saved to {out}")


if __name__ == "__main__":
    main()
