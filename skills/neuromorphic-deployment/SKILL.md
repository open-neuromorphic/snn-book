---
name: neuromorphic-deployment
description: >-
  Load when the user wants to deploy an SNN on neuromorphic hardware, or asks
  why deployment/mapping fails: hardware target constraints (platforms are
  fragmented, no standardization), right-sizing / sizing studies, the toolchain,
  device mismatch, encoding efficiency vs. spike traffic, and which metrics
  to report. Quickstart: `examples/deployment_checklist.py`, which prints the
  co-design checklist and the metrics template.
license: CC-BY-4.0
metadata: {display-name: "Neuromorphic Deployment", book-version: "0.8"}
---

# Neuromorphic Deployment — get your model onto the chip

## Quickstart (no dependencies)

    python skills/neuromorphic-deployment/examples/deployment_checklist.py   # from the repo root
    python examples/deployment_checklist.py                                   # from this skill's directory (e.g. after `npx skills add`)

Expected: prints the pre-mapping checklist, the hardware-software co-design
loop, and the metrics template. No numbers — the figures that matter here are
properties of *your* mapped system, and this chapter deliberately gives none.

<!-- expect: 2. CO-DESIGN LOOP — a failed mapping is feedback, not an ending: -->

## Cheat sheet — decisions

| question | answer |
|---|---|
| which neuron model? | check the target's operator support FIRST — the choice can lock you into one platform |
| is my network too big? | run a sizing study: shrink it until accuracy/latency/energy breaks |
| preprocessing on CPU/DSP or in the SNN? | balance SNN resources vs. generic compute; watch who does the heavy lifting |
| analog substrate? | train/validate robust to device-to-device mismatch |
| rate encoding on this chip? | can be power-hungry — sparse temporal codes may be far cheaper |
| mapped but failing? | routing bottleneck / memory overflow / energy trace = feedback: revise model or target (co-design loop) |

## Metrics to report

Define the measurement boundary FIRST (include preprocessing, sensor
formatting, host scheduling, data movement). Then: task quality; latency on
the *mapped* system; energy per inference (edge) vs. throughput + tail
latency under batching (server); idle/active/dynamic power separately; memory
& state footprint. Rule: pick the smallest mapped system meeting quality +
latency + energy + memory + tooling constraints.

## "It doesn't work" checklist

- **Mapping fails** -> neuron model / operator unsupported on the target; the
  toolchain (partition/place/route/compile) is part of the design space.
- **Accuracy drops on hardware** -> quantization too aggressive, or mismatch noise.
- **Energy worse than expected** -> encoding generates too much spike traffic;
  memory movement dominates.

## Source chapters (read for depth)

- `topics/3_1_motivation.md` — anchors: `(chapter:motivation)=`, `(sec:motivation-deployment)=`, `(sec:motivation-hardware-target)=`, `(sec:motivation-sizing)=`, `(sec:motivation-hardware-tooling)=`, `(sec:motivation-performance-metrics)=` — online: https://snnbook.net/topics/motivation

(Chapters on hardware design principles, the toolchain, interoperability, and
performance modelling are drafts in preparation.)
