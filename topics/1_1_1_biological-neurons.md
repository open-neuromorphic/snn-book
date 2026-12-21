---
authors:
- name: Hadjiivanov, Alexander
  affiliation: Netherlands eScience Center
---
(chapter:biological-neurons)=
# Biological Neurons

Biological neurons are specialized cells that play a central role in sensing,
information processing, cognition and learning, controlling essential
involuntary
functions of the body (such as breathing, heart rate, and hormone regulation),
as well as voluntary functions (such as fine and coarse motor control)
that allow animals to move
in space and manipulate their environment.
A peculiar feature of neurons is that once they mature, they lose the
ability to undergo mitosis and cannot divide like other cells
[@Aranda-Anzaldo-2012-PostmitoticState].
Nevertheless, new neurons are still generated in
in certain parts of the nervous system, such as in the olfactory bulb
and the hippocampus [@Appleby.Kempermann.ea-2011-RoleAdditive].

This chapter introduces the main components of a typical neuron 
(@fig:bio-neuron).  
The anatomical structure of the neuron is highly specialized for communication.
While neurons can communicate with many different types of cells,
in this chapter we focus on neuron-to-neuron communication.
We begin by introducing 
the [membrane](#sec:membrane) as the key component enables the neuron
to process information in the form of electrical signals.

Some neurons can capture input stimuli directly from the environment.
For example, in the retina, light is absorbed by a special type of cell called
a **photoreceptor**,<!-- See Issue #118: https://github.com/open-neuromorphic/snn-book/issues/118 -->
which triggers a series of chemical reactions and
electrical connections that ultimately translate the intensity of the absorbed
light into electrical current.
However, the majority of neurons receive their input **from other neurons**, 
typically in the form of brief electrical pulses known as 
[action potentials](#sec:action-potential).
This process is supported by various intra-cellular metabolic and 
homeostatic mechanisms.
 
We follow a full cycle in the propagation of information within a single neuron.
This process starts with the conversion of a chemical signal 
(manifested as [neurotransmitters](#sec:neurotransmitters)) into 
an electrical signal inside the neuron's [synapses](#sec:synapses). 
This signal travels along the [dendrites](#sec:dendrites) 
into the [soma](#sec:soma) (or cell body) and finally along the 
[axon](#sec:axon) all the way to synapses interfacing with other neurons.
This is where the signal is converted back into a chemical signal in the form
of neurotransmitters, thus completing the cycle.
Other components, such as the **axon hillock**, **myelin sheath**, 
**nodes of Ranvier**, and **ion channels** 
(@fig:bio-neuron) are also introduced in the relevant sections.
This condensed overview of the propagation of information inside and across
neurons is presented in more detail in the subsections below.

While ultimately each component of the neuron contributes to the
function and dynamics of a neuron, in this chapter we concentrate on the 
aforementioned main components as they are of primary interest for neuron 
modelling. However, it is worth noting that the computational complexity 
of simulating a biological neuron depends on the desired fidelity.
In other words, a simulation that takes into account only the dynamics of the 
soma is computationally **simpler** and **more efficient** than one that also 
includes the dynamics of other parts, such as the axon and the ion channels.

```{figure} ../assets/topic_1/chapter_1_1/bio_neuron.png
:label: fig:bio-neuron
:align: center

A biological neuron.
In this chapter, we cover the main structural parts of the neuron, namely
the membrane, dendrites, synapses, neurotransmitters, the soma, and the axon.
Adapted from
[Complete neuron cell diagram](https://en.wikipedia.org/wiki/File:Complete_neuron_cell_diagram_en.svg)
by [LadyofHats](https://commons.wikimedia.org/wiki/User:LadyofHats),
public domain, Wikimedia Commons.
```
(sec:membrane)=
# Membrane

Like any other cell in the body, the neuron has a cell **membrane** that
isolates it from other cells. The membrane is composed of a double lipid layer
which acts as a strong insulator and allows the neuron to maintain an internal
environment that is different to the intercellular environment.
However, the membrane also incorporates specialised structures known as
**ion channels** that make the membrane **semipermeable**, allowing certain ions
(such as $Na^{+}$, $K^{+}$ and $Ca^{2+}$) to pass selectively 
through the membrane when certain conditions are met. This combination of 
strong insulation and selective permeability allows the neuron to build up 
electrical charge by accumulating different ions on either side of 
the membrane. The potential difference arising from this charge buildup is 
known as the {term}`membrane potential<membrane potential>`.
In humans, the membrane potential of most neurons
in the absence of any external stimulation is around $−70~mV$
[@Coward-2013-TheoreticalNeuroscience].
This is known as the {term}`resting potential<resting potential>`.

The neuron membrane behaves in a way similar to an 
[$RC$ circuit](#sec:biological-vs-spiking-neurons), 
which combines a resistor and a capacitor (with corresponding 
resistance $R$ and capacitance $C$). The resistance is characterised
by the impedance of motion of ions across the membrane, which depends on the 
size, distribution and density of ion channels. 
The membrane itself acts as the insulator, and 
the intercellular and intracellular environments act as the 
capacitor's electrodes. The product of $R$ and $C$, denoted as $\tau$,
is known as the {term}`membrane time constant<membrane time constant>`. 
It is a fundamental characteristic
of the membrane that represents how quickly it charges and discharges.
This property determines many other characteristics of the neuron, for instance,
how quickly or frequently it produces 
[action potentials](#sec:action-potential).

(sec:action-potential)=
# Action potential
The **action potential** is an **electrical signal** that is the biological 
equivalent of a {term}`spike<spike>`, which is introduced in detail 
in [](#spiking). An action potential manifests as a rapid temporary
change in the [membrane potential](sec:membrane-potential) of the neuron.
As mentioned in the introduction, 
the action potential is the basic unit of the language that 
neurons use to communicate with each other.
As such, it is a central concept in the study and modelling of neurons, and a
substantial portion of the neuromorphic field is dedicated to emulating the
processes that stem from or lead to action potentials.
It is noteworthy that the action potential is a **functional property** 
of the neuron, in contrast to the **structural components** covered below.

Despite the considerable variation that neurons display in terms of morphology, 
dynamics and functional properties, almost all types of neurons generate or
receive action potentials.
The basic processes of generating and receiving an action potential is also 
remarkably consistent across neuron types and involves the entire neuron. 
This process begins at the [dendrites](#sec:dendrites), passes through 
the [soma](#sec:soma) and ends at the [axon](#sec:axon).
At either end, the process is typically mediated by 
[neurotransmitters](#sec:neurotransmitters), which propagate action 
potentials across the physical gap between neurons 
inside a [synapse](#sec:synapses).

```{figure} ../assets/topic_1/chapter_1_1/action_potential.png
:label: fig:action-potential
:align: center

An illustration of the process of rapid depolarization that leads
to an action potential. Credit:
[Chris 73](https://en.wikipedia.org/wiki/User:Chris_73)
[CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/),
Wikimedia Commons.
```
<!-- TODO: Interactive / dynamic plot. -->

(sec:neurotransmitters)=
# Neurotransmitters
As mentioned above, the action potential is an electrical signal. 
Most cells, including neurons, are electrically insulated from each other,
which prevents action potentials generated by one neuron from propagating
into another neuron without some intermediary mechanism.
This role is played by **neurotransmitters**, which are
chemicals specialising in transporting electrical signals across the physical 
gap (known as the [synaptic cleft](#sec:synapses)) between two neurons.
Among other things, this physical gap ensures that the communication is 
**unidirectional**. In practice, this means that action potentials can 
propagate from a source neuron to a receiving neuron, but not in the opposite
direction **along the same synapse**. This is analogous to a phone that can
only transmit a signal in one direction, so in order for the recipient of a call 
to talk back to the caller, they must use another phone transmitting in the 
opposite direction. 

When an action potential reaches the synaptic cleft from the 'emitting' 
(pre-synaptic) neuron and cannot propagate electrically any further, 
it causes **synaptic vescicles** containing neurotransmitters to burst. 
The neurotransmitters enter the synaptic cleft and quickly diffuse 
across it to the receiving (post-synaptic) neuron, where they bind to 
specialized receptors. 
This causes **ion channels** in the post-synaptic neuron's 
membrane to open. As sodium and calcium ions
($Na^{+}$ and $Ca^{2+}$) flow through these channels and enter the
interior of the neuron, the balance of charge across the membrane changes. 
This flow of charge induces a small electric potential
inside the [dendrites](#sec:dendrites) of the post-synaptic neuron.
These potentials can be **excitatory** or **inhibitory** depending on the
type of neurotransmitter. Excitatory post-synaptic potentials (EPSPs),
which are induced by excitatory neurotransmitters such as glutamate,
depolarize the membrane and bring it closer to a level
where an action potential can be generated. Conversely, inhibitory
post-synaptic potentials, which are induced by inhibitory neurotransmitters 
such as GABA, polarize the membrane further, making it less likely
to generate an action potential.
These opposing effects play a crucial role in learning
and ensuring the stability of brain activity as a whole.

Most types of neurons release the same set of neurotransmitters at all of their
synapses. Accordingly, most synapses have a reliable net inhibitory or
excitatory effect on the neurons at the receiving end.
Remarkably, the ratio of excitatory to inhibitory neurons in the brain seems
to be stable at about $4:1$ [@Sahara.Yanagawa.ea-2012-FractionCortical].
```{aside}
The observation that a neuron releases the same set of neurotransmitters
from all of its synapses is known as **Dale's principle**.
While it generally holds true, it is subject to ongoing discussion
[@Gutierrez.Baas-Thomas.ea-2026-WhatDale].
```

```{note}
As with every other model of a physical system, artificial
[spiking neurons](#spiking) (and {term}`SNN`s) deviate
from their biological counterparts, unless special measures are taken
to ensure that they do not.
For instance, SNNs are rarely initialized in a way that ensures
a specific ratio of excitatory to inhibitory connections.
Furthermore, the overhelming majority of neurons release one type
of neurotransmitter (excitatory or inhibitory), whereas in the case of SNNs
learning rules such as backpropagation can turn an excitatory
connection into an inhibitory one and vice versa.
```

(sec:synapses)=
# Synapses

Neurons are connected to each other via **synapses**,
which are channels that allow [action potentials](#sec:action-potential)
to propagate between two neurons with the help of 
[neurotransmitters](#sec:neurotransmitters).

There are two distinct types of biological synapses: **electrical** and 
**chemical**.
Electrical synapses, also known as **gap junctions**
[@Shimizu.Stopfer-2013-GapJunctions], are conductive channels that allow
ions to flow directly from one cell to another, enabling
almost instantaneous, synchronized communication.
Importantly, this communication is **bidirectional**,
meaning that ions can flow from either neuron into
the other, so there are no distinct 'emitting' and 'receiving' neurons.
This mechanism is critical for ensuring rapid responses that are more or less
automatic. For instance, gap junctions exist between two types of neurons
(photoreceptors and horizontal cells)<!-- See Issue #118: https://github.com/open-neuromorphic/snn-book/issues/118 -->
in the very first layers of the
retina, which plays a role in the rapid adaptation of the retina to
changes in illumination.
Gap junctions also play an important role in the
synchronization of brain waves [@Bennett.Zukin-2004-ElectricalCoupling].

In contrast, chemical synapses are characterized by the presence
of a physical gap (known as the **synaptic cleft**) between
an [axon](#sec:axon) on the side of the emitting neuron and a 
[dendrite](#sec:dendrites) on the side of the receiving neuron.
Chemical synapses contain multiple tiny capsules called **vesicles** that are
full of [neurotransmitters](#sec:neurotransmitters).
When an action potential arrives at a synapse on the side of the emitting 
(pre-synaptic) neuron,
it causes vesicles to burst and release their neurotransmitters into
the synaptic cleft. These neurotransmitters diffuse across the gap and
reach the tips of **dendritic spines** located on the
[dendrites](#sec:dendrites) of the receiving (post-synaptic) neuron. 
Each neurotransmitter type binds
to specialised receptors on the tips of dendritic spines, triggering a response
that opens [ion channels](#sec:neurotransmitters) to allow ions to flow from the
intercellular space into the neuron. The influx of ions changes the
electric potential inside the dendrite of the receiving neuron, inducing
dendritic current that propagates to the soma of the receiving neuron,
where it contributes to the total activation of the neuron.

This mechanism involving a physical gap that needs to be bridged with chemical
neurotransmitters ensures that communication is **unidirectional**,
with distinct source (pre-synaptic) and target (post-synaptic) neurons. 
Since induced dendritic
currents do not propagate directly back through the synapse,
the brain employs a range of other mechanisms enabling post-synaptic neurons
to provide feedback to pre-synaptic ones.

<!-- TODO: Plasticity in the brain. -->

(sec:dendrites)=
# Dendrites

Dendrites are the primary structures responsible for receiving inputs from
other neurons. They are active processing
units that can locally filter, amplify or otherwise modulate
incoming signals. A neuron can have thousands of dendrites, each of which 
features tiny membrane protrusions called **dendritic spines** that can 
take a variety of shapes and sizes. 
The tip of a dendritic spine forms the receiving end of a 
[synapse](#sec:synapses), which contains specialised receptors that bind with 
[neurotransmitters](#sec:neurotransmitters)
released by the **synaptic boutons** at the tip of the [axons](#sec:axon) of
pre-synaptic neurons.

Upon receiving stimuli via the dendrites, the ion channels of the neuron open,
and the membrane potential changes due to the inflow and outflow of ions across
the cell membrane. This direction of this change (positive or negative) depends 
on whether the neurotransmitter received by the dendrites is **excitatory** or
**inhibitory**. The change in membrane potential induces a small **dendritic 
current** that propagates all the way to the [soma](#sec:soma), which integrates
the cumulative effect of hundreds or even thousands dendritic currents.

(sec:soma)=
# Soma

The cell body of the neuron, known as the **soma**, contains the nucleus and
essential organelles (such as ribosomes and mitochondria) that are necessary
for maintaining the neuron's physiological functions. 
The soma also serves as the primary site for integrating all signals generated 
by external stimuli or other neurons.
This integration occurs across the neuron's cell membrane.

If [dendrites](#sec:dendrites) provide enough excitatory dendritic current
to push the membrane potential beyond a certain
**threshold** (generally around $−55~mV$), the membrane enters a process of
rapid **depolarization**, reaching a level of up to $+40~mV$.
Immediately after that, the membrane undergoes **repolarization**
to the point where it overshoots the resting potential, 
resulting in a state of **hyperpolarization**.
The period of time during which the membrane is in
a hyperpolarized state is also called the **{term}`refractory period`**.
Note that it is highly unlikely for the neuron to generate another action 
potential during the refractory period.
The membrane eventually recovers to the resting potential after a certain
amount of time (generally less than $2~ms$). 

```{aside}
It is important to mention that the **threshold** is not a physical quantity 
that can be measured directly; rather, it emerges dynamically from the current
neuron state, particularly the membrane depolarization level, the amount of
incoming current from the dendrites, and the membrane time constant.
```

The rapid depolarisation and repolarization of the membrane potential
is the driving force behind the generation of a new 
[action potential](#sec:action-potential) at the 
[axon hillock](#sec:axon) (@fig:action-potential).
This action potential propagates down the [axon](#sec:axon) until it reaches
[synapses](#sec:synapses) that interface with other neurons.

(sec:axon)=
# Axon

The axon is a wire-like structure that extends from the soma to other neurons.
It is the primary output channel of the neuron.
In some cases, the axon can reach a length of more than one meter
[@bear2025neuroscience].
While a single neuron can have hundreds or thousands of dendrites,
it typically has only one axon, with rare exceptions including multiaxonal 
[@BaccusOlveczkyManuEtAl_2008_RetinalCircuitThatb] and anaxonal
[@Wu.Ivanova.ea-2011-ActionPotential] amacrine cells in the retina.

The neuron integrates the influx of current received via dendrites
in the [soma](#sec:soma) and generates an 
[action potential](#sec:action-potential) at the **axon hillock**,
a crucial junction between the soma and the axon.

In many neurons, the axon is wrapped in a lipid-rich myelin layer known as
the **myelin sheath**.
Myelin acts as an insulator and prevents the dissipation of charge.
In axons with a myelin sheath, the transmission of action potentials is
much faster than in unmyelinated axons.

```{aside}
The boost in transmission speed is enabled by little gaps in the myelin sheath
known as **nodes of Ranvier**.
These gaps allow the action potential to regenerate at each node,
creating the effect of "jumping" from one node to another
in a process known as **saltatory conduction**.
```

The axon terminates in [synaptic boutons](#sec:synapses), which are
specialized structures that transmit the signal to other cells, usually via
[neurotransmitters](#sec:neurotransmitters).
This process completes the life cycle of the action potential by converting 
it from an **electrical** signal into a **chemical** one.

# Summary

In short, in a biological neuron, **dendrites** receive signals from
pre-synaptic neurons with the aid of **synapses** and **neurotransmitters**, 
and the **soma** integrates those signals. If the effect of
the integrated signals is **excitatory**, then an **action potential** is 
generated and communicated to other neurons via the **axon**. 
If the effect of the integrated signals is **inhibitory**, 
then it _reduces_ the ability of the post-synaptic neuron to generate an 
action potential.

In the next chapter ([](#spiking)), we will cover the basics of spiking
neurons, which are artificial models of biological neurons.
