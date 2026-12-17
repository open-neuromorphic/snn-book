---
name: plasticity
description: >-
  Load when the user wants STDP / LTP / LTD working in code RIGHT NOW
  (spike-timing-dependent weight updates, local online learning for SNNs), or
  asks how synapses learn from pre/post spike timing. Quickstart:
  `examples/stdp.py`.
license: CC-BY-4.0
metadata: {display-name: "Synaptic Plasticity", book-version: "0.8"}
---

# Synaptic Plasticity — watch a synapse learn in 30 seconds

## Quickstart (numpy only)

    python skills/plasticity/examples/stdp.py   # from the repo root
    python examples/stdp.py                     # from this skill's directory (e.g. after `npx skills add`)

Expected (deterministic), verbatim:

    pre before post (+5 ms): dW = +0.0779, weight 0.5000 -> 0.5779
    post before pre (-5 ms): dW = -0.0779, weight 0.5779 -> 0.5000

plus the STDP curve in `stdp.png`.

<!-- expect: pre before post (+5 ms): dW = +0.0779, weight 0.5000 -> 0.5779 -->
<!-- expect: post before pre (-5 ms): dW = -0.0779, weight 0.5779 -> 0.5000 -->

## Cheat sheet

| knob | start with | note |
|---|---|---|
| dt convention | dt = t_post - t_pre | the sign of dt IS the rule |
| LTP (dt > 0) | dW = A+ exp(-dt/tau+) | {eq}`eq:ltp`; pre before post -> strengthen |
| LTD (dt < 0) | dW = -A- exp(dt/tau-) | {eq}`eq:ltd`; pre after post -> weaken |
| A±, tau± | A± = 0.1, tau± = 20 ms | small tau = only tightly correlated spikes count |

## "It doesn't work" checklist

- **Weight only ever grows** -> dt sign flipped; check t_post - t_pre.
- **No change for distant spikes** -> expected: exponential decay with |dt|;
  raise tau± to be more tolerant.
- **Updates too large / unstable** -> lower A± (the learning rate).

## Concepts in five bullets

- A plastic synapse changes weight with activity: LTP up, LTD down.
- STDP = LTP + LTD: dW depends on the spike-time difference, decaying
  exponentially with |dt|.
- Basis of local, bio-inspired, on-chip learning rules (with eligibility
  traces / three-factor rules — see the training topic).

## Source chapters (read for depth)

- `topics/1_6_plasticity.md` — anchors: `(chapter:plasticity)=` — online: https://snnbook.net/topics/plasticity
