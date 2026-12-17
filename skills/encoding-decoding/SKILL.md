---
name: encoding-decoding
description: >-
  Load when the user asks which encoding to use for their input, wants to turn
  continuous data into spikes (or spikes back into values) RIGHT NOW, or
  their encoded signal lost its negative part. Quickstart:
  `examples/encodings.py`. Covers rate
  (Poisson / neuron / two-neuron), temporal (TTFS, GRF) encoding, rate
  decoding, and spike traces.
license: CC-BY-4.0
metadata: {display-name: "Encoding & Decoding", book-version: "0.8"}
---

# Encoding & Decoding — data in, spikes out, in 30 seconds

## Quickstart (numpy only)

    python skills/encoding-decoding/examples/encodings.py   # from the repo root
    python examples/encodings.py                            # from this skill's directory (e.g. after `npx skills add`)

Expected (deterministic), verbatim:

    two-neuron encoding of sin: 39 spikes (e=+1, positive half), 39 spikes (e=-1, negative half)
    TTFS latencies: I=0.2 -> 80 steps, I=0.5 -> 50 steps, I=0.9 -> 10 steps
    rate decode of e=+1 neuron over 200 steps: 0.195 spikes/step

plus `encodings.png`. Larger input, shorter TTFS delay; both halves of the
sine encoded.

<!-- expect: two-neuron encoding of sin: 39 spikes (e=+1, positive half), 39 spikes (e=-1, negative half) -->
<!-- expect: TTFS latencies: I=0.2 -> 80 steps, I=0.5 -> 50 steps, I=0.9 -> 10 steps -->
<!-- expect: rate decode of e=+1 neuron over 200 steps: 0.195 spikes/step -->

## Cheat sheet — which encoding when

| situation | use |
|---|---|
| default, simple, pairs with rate-based training | rate: Poisson or neuron encoding |
| signed signal (positive AND negative values) | two-neuron encoding: e = +1 and e = -1 — a single neuron silently loses one half |
| latency/power constrained, no integration window wanted | temporal: TTFS (one spike, delay ~ 1/input) or GRF population |
| input range unknown in advance | avoid GRF (needs [u_min, u_max]); normalize channels to [0, 1] first if you use it |
| decoding for classification | rate decoding {eq}`eq:rate-dec-1`: argmax_i sum_t S_i[t]; CE loss on the decoded mean rate |
| smooth differentiable readout | spike trace {eq}`eq:spk-trace-dsct`: z[t] = a z[t-1] + (1-a) S[t], a = exp(-dt/tau_z) — here `a` IS the retention factor, unlike v_decay in `snn-fundamentals` |

## "It doesn't work" checklist

- **Negative half of my signal vanished** -> you used one neuron with e = +1;
  add the e = -1 neuron (see quickstart: both halves spike).
- **TTFS delay not shrinking with input / inputs below threshold never spike**
  -> delays are l = tau(1 - I) for I > theta, infinite otherwise; normalize inputs above theta.
- **GRF neurons all-or-none** -> mu_i / sigma must cover your input range, beta in (1, 2).
- **Rate decoding too noisy** -> average over more time steps T.

## Concepts in five bullets

- Rate encoding: value -> spike rate, one encoder per input dimension.
- Neuron encoding (NEF-style): J[t] = alpha e x[t] + J_bias drives an IF/LIF
  ({eq}`eq:enc-nrn-jt`).
- TTFS: first spike only, delay inversely proportional to input — linear
  l = tau(1 - I) for I > theta (at/below theta: no spike, infinite delay), or
  logarithmic l = tau log(I / (I - theta)).

> Chapter discrepancy, for the authors (lands on the chapter branch): the
> printed linear map `max(tau(1 - I), tau(1 - theta))` is constant for every
> I > theta, contradicting the chapter's own prose ("a strong stimulus
> translates into a spike with a short delay"). The operator is almost
> certainly meant to be min — but even then the chapter clamps sub-threshold
> inputs to tau(1 - theta) while its prose says inputs beyond the cutoff have
> infinite delay and never spike, which is what the quickstart implements.
> The skills follow the prose; don't "fix" the operator here unilaterally.
- GRF: population of M Gaussians over [u_min, u_max] ({eq}`eq:grf-mean`,
  {eq}`eq:grf-sigma`); closer to a field's mean -> earlier spike; threshold
  sparsifies.
- Rate decoding r_i = sum_t S_i[t] / T; spike trace = low-pass filter on spikes.

## Source chapters (read for depth)

- `topics/1_3_1_rate-enc.md` — anchors: `(chapter:rate-enc)=` — online: https://snnbook.net/topics/rate-enc
- `topics/1_3_2_temp-enc.md` — anchors: `(chapter:temp-enc)=` — online: https://snnbook.net/topics/temp-enc
- `topics/1_3_3_decoding.md` — anchors: `(chapter:decoding)=` — online: https://snnbook.net/topics/decoding
