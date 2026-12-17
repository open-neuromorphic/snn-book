---
name: snn-fundamentals
description: >-
  Load when the user wants to simulate spiking neurons RIGHT NOW (IF/LIF from
  scratch, copy-paste runnable), asks how spiking neurons differ from
  artificial neurons, or their neuron never spikes. Quickstart:
  `examples/lif_step.py`. Covers discrete-time
  IF/LIF equations, forward-Euler discretization, hard/soft reset,
  statefulness, and the rate approximation vs. ANNs.
license: CC-BY-4.0
metadata: {display-name: "SNN Fundamentals", book-version: "0.8"}
---

# SNN Fundamentals — get a neuron spiking in 30 seconds

## Quickstart (numpy only; bare clone + `pip install -r skills/requirements.txt` is enough)

    python skills/snn-fundamentals/examples/lif_step.py   # from the repo root
    python examples/lif_step.py                             # from this skill's directory (e.g. after `npx skills add`)

Expected (deterministic), verbatim:

     IF neuron (v_decay=0.0): 11 spikes in 100 steps (rate 110 Hz at dt=1ms)
    LIF neuron (v_decay=0.1): 5 spikes in 100 steps (rate 50 Hz at dt=1ms)

plus `lif_step.png` next to the script. Spikes on the plot = your setup works.

<!-- expect: IF neuron (v_decay=0.0): 11 spikes in 100 steps (rate 110 Hz at dt=1ms) -->
<!-- expect: LIF neuron (v_decay=0.1): 5 spikes in 100 steps (rate 50 Hz at dt=1ms) -->

## Cheat sheet — defaults that work

| knob | start with | note |
|---|---|---|
| dt | 1 step (1 ms if time-accurate) | forward Euler with h = 1, {eq}`eq:forward-euler` |
| IF voltage | V[t] = V[t-1] + I[t] | non-decaying, {eq}`eq:discrete-if` |
| LIF voltage | V[t] = (1 - v_decay) V[t-1] + I[t] | {eq}`eq:discrete-lif`; keep 0 < v_decay < 1; v_decay = 0 makes LIF = IF |
| current | I[t] = (1 - i_decay) I[t-1] + w S_in[t] | i_decay = 1 drops current memory |
| threshold | V_thr = 1.0, fixed | adaptable thresholds exist |
| reset | hard: V <- V_rest (0) | soft: V <- V - V_thr keeps the excess input |

Notation used across the whole book: S(t)/S[t] spike, I current, V voltage.

**v_decay is the leak, not the retention.** Topic 2 and the
`surrogate-gradient-training` skill write the same update with the retention
factor beta = 1 - v_decay, i.e. V[t] = beta V[t-1] + I[t]. Same equation,
complementary knob — beta near 1 is long memory, v_decay near 1 is no memory.

**Reset convention differs by topic.** This chapter defaults to *hard* reset;
topic 2 (and the training skill) uses *soft* reset, because the subtraction
term -S[t] V_thr is what keeps the membrane differentiable for BPTT. Pick one
deliberately — hard reset with the beta update is the combination neither
chapter endorses.

## "It doesn't work" checklist

- **No spikes ever** -> input current too small vs. V_thr (LIF steady state is
  I / v_decay); test the spike BEFORE resetting; keep 0 < v_decay < 1.
- **Voltage explodes / NaN** -> forgot the reset, or v_decay >= 1.
- **IF and LIF behave identically** -> v_decay = 0 makes LIF = IF by design.
- **Want time-accurate dynamics** -> pick dt (e.g. 0.001 s) and derive the leak
  from tau_m: forward Euler gives v_decay = dt/tau_m; matching the exact
  solution gives v_decay = 1 - exp(-dt/tau_m). Papers writing
  "decay = exp(-dt/tau_m)" mean the *retention* factor (1 - v_decay here);
  substituting it for v_decay inverts the leak — at dt = 1 ms, tau_m = 10 ms it
  leaves 0.095 retention instead of 0.905, and the neuron never spikes.

## Concepts in five bullets

- Spiking neurons are hybrid: analog integration inside, discrete spikes out —
  sparser and more energy-efficient on neuromorphic hardware.
- They are stateful and implicitly recurrent (V[t] depends on V[t-1]);
  artificial neurons are stateless, so SNNs are inherently temporal.
- Discretize the continuous ODEs with forward Euler: y[n+1] = y[n] + h f(n, y[n]).
- Rate approximation: an ANN neuron ~ the steady-state firing rate of a
  spiking neuron (a LIF rate profile matches sigmoid/ReLU) — the basis of
  ANN-to-SNN conversion.
- Point neurons ignore spatial structure (ion channels, axon): IF, LIF, ...

## Source chapters (read for depth)

- `topics/0_why_snns.md` — anchors: `(why_snns)=` — online: https://snnbook.net/topics/why-snns
- `topics/1_2_1_point-neurons.md` — anchors: `(chapter:point-neurons)=`, `(sec:spk-nrn-if)=`, `(sec:spk-nrn-lif)=` — online: https://snnbook.net/topics/point-neurons
- `topics/1_2_3_spk-vs-artfcl.md` — anchors: `(chapter:spk-vs-artfcl)=` — online: https://snnbook.net/topics/spk-vs-artfcl
- `topics/a_point_neurons_discretization.md` — anchors: `(point_neurons_discretization)=`, `(sec:forward-euler)=`, `(sec:discretizing-if-neuron)=`, `(sec:discretizing-lif-neuron)=` — online: https://snnbook.net/topics/a-point-neurons-discretization
