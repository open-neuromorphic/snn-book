---
name: surrogate-gradient-training
description: >-
  Load when the user wants to TRAIN an SNN and see accuracy fast (surrogate
  gradients + BPTT, numpy-only runnable example), or their SNN doesn't learn /
  gradients are zero / nothing spikes. Quickstart:
  `examples/train_bars.py`. Covers
  credit assignment in space/time, the Heaviside non-differentiability
  problem, surrogate functions, simplified LIF, CE-on-membrane loss, and rate
  decoding.
license: CC-BY-4.0
metadata: {display-name: "Surrogate Gradient Training", book-version: "0.8"}
---

# Surrogate Gradient Training — train an SNN in about a minute

## Quickstart (numpy only, synthetic 4-class bars data, no MNIST download)

    python skills/surrogate-gradient-training/examples/train_bars.py   # from the repo root
    python examples/train_bars.py                                        # from this skill's directory (e.g. after `npx skills add`)

Expected (seed fixed), verbatim first and last lines:

    epoch   0: loss 8.858  test acc 0.703
    final test accuracy: 1.000

test accuracy reaches 1.000 by epoch 10; plot saved as `train_bars.png`. For
the book's MNIST version (784-1000-10, T=25) see
`topics/2_2_surrogate_gradients.md` (online: https://snnbook.net/topics/surrogate-gradients)
— swap `make_bars()` for real data.

<!-- expect: epoch   0: loss 8.858  test acc 0.703 -->
<!-- expect: final test accuracy: 1.000 -->

## Cheat sheet — defaults that work

| knob | start with | note |
|---|---|---|
| neuron | simplified LIF | {eq}`eq:sg-simplified-lif`: V[t+1] = beta V[t] + W X[t+1] - S[t] V_thr; S = Theta(V - V_thr) |
| reset | soft (by subtraction) | the -S[t] V_thr term IS the reset; topic 1 and `snn-fundamentals` default to hard reset instead |
| beta | 0.9–0.95 | {eq}`eq:sg-decay-rate`: beta = 1 - 1/tau_m = 1 - v_decay, the complement of topic 1's leak rate; higher = longer memory, slower convergence |
| threshold | 1.0 | |
| surrogate | arctangent | {eq}`eq:sg-atan`, evaluated on the **centred** membrane U = V - V_thr: dS~/dU = 1/(pi (1 + (pi U)^2)). SuperSpike/sigmoid/etc. work too — choice matters little |
| loss | cross-entropy on MEMBRANE potentials, summed over t | {eq}`eq:sg-ce-loss`; never on raw 0/1 spikes |
| readout | rate coding: argmax_i sum_t S_i[t] | |
| lr / batch | 5e-4 / 128 (book MNIST); scale up for tiny nets | |

## "It doesn't work" checklist

- **Gradients zero / no learning** -> the Heaviside derivative is 0 almost
  everywhere: the backward pass must use the surrogate (forward keeps Theta).
- **Surrogate gradient vanishes for spiking neurons** -> you evaluated it on
  the raw membrane V instead of U = V - V_thr. Every surrogate in the book's
  table peaks at U = 0, i.e. *at* the threshold; feeding V peaks it at V = 0
  instead, so the neurons closest to firing get the least gradient. The book's
  table writes V but its code passes `v - threshold`.
- **Loss on spikes instead of membrane** -> CE needs softmax(V); spikes are 0/1.
- **Accuracy stuck low** -> raise beta (0.95+) or T; check reset-by-subtraction
  is in the membrane update.
- **NaN / exploding** -> lower lr; keep beta < 1.
- **Out of memory on long sequences** -> truncated BPTT: backprop only K steps.

## Concepts in five bullets

- Credit assignment: which weights, at which timesteps, caused the error? BPTT
  sums the per-step gradients of the shared weight: dL/dw = sum_t dL/dw|_t.
- Surrogate gradients: smooth derivative in the backward pass, Heaviside in
  the forward pass — spikes stay discrete at inference.
- Unrolled-in-time LIF = deep net with shared W; gradient from k steps back
  scales as beta^k.
- Loop: forward (store states) -> CE loss per step -> BPTT with surrogate ->
  SGD. In frameworks: torch.autograd.Function / JAX custom_vjp.
- When to use what: labels + memory -> this (default). On-chip/local ->
  STDP/eligibility. Sparse reward -> RL. No gradient -> evolution.

## Source chapters (read for depth)

- `topics/2_1_credit_assignment.md` — anchors: `(credit_assignment)=` — online: https://snnbook.net/topics/credit-assignment
- `topics/2_2_surrogate_gradients.md` — anchors: `(surrogate_gradients)=` — online: https://snnbook.net/topics/surrogate-gradients
