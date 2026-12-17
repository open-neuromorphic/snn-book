"""Quickstart: deployment checklist + metrics report template for getting an
SNN onto neuromorphic hardware (distilled from topics/3_1_motivation.md).

Run:
    python skills/neuromorphic-deployment/examples/deployment_checklist.py

Expected: prints the pre-mapping checklist, the hardware-software co-design
loop, and a fill-in metrics table. No dependencies.
"""

PRE_MAPPING = """\
1. PRE-MAPPING — does the target support your model?
   [ ] neuron model (IF/LIF/adaptive...) supported as an operator?
   [ ] synapse dynamics, routing mechanism, memory layout OK?
   [ ] quantization level acceptable for your accuracy target?
   [ ] analog/mixed-signal substrate -> trained/validated against device mismatch?
   [ ] learning rules needed on-chip, or is offline training enough?
   [ ] encoding efficient for this chip's spike traffic? (rate codes can be
       power-hungry; sparse temporal codes may be far cheaper)
   [ ] toolchain (partition/place/route/compile) can map it at all?
"""

CO_DESIGN_LOOP = """\
2. CO-DESIGN LOOP — a failed mapping is feedback, not an ending:
   choose model -> map to target -> measure -> revise model or target -> repeat
"""

METRICS = """\
3. METRICS — define the measurement boundary FIRST (include preprocessing,
   sensor formatting, host scheduling, data movement), then report:
   [ ] task quality        (accuracy / reward / optimality gap)
   [ ] latency            (on the MAPPED system, not simulator steps)
   [ ] energy/inference   (edge)   vs. throughput + tail latency under batching (server)
   [ ] idle / active / dynamic power, reported separately
   [ ] memory & state footprint (weights, neuron state, routing state, buffers)

   Rule of thumb: pick the SMALLEST mapped system that meets the application's
   quality, latency, energy, memory, and tooling constraints -- not the most
   accurate network in isolation. Run a sizing study (shrink the network until
   a constraint breaks) to see how much heavy lifting your preprocessing does.
"""


def main():
    print("Neuromorphic deployment quickstart (from topics/3_1_motivation.md)")
    print("=" * 70)
    print(PRE_MAPPING)
    print(CO_DESIGN_LOOP)
    print(METRICS)
    print("Book chapters on hardware design principles, the toolchain,")
    print("interoperability, and performance modelling are drafts in preparation.")


if __name__ == "__main__":
    main()
