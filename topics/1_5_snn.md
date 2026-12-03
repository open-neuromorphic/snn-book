(snn)=
# What is a Spiking Neural Network?

```{draft}
```

Previously, we saw how spiking neurons approximate the behavior of biological
neurons by integrating incoming signals and generating spike trains. In order to
perform more complex computations, we can connect multiple spiking neurons
together to form a spiking neural network (SNN). The behavior of an SNN is a
function of both the dynamics of the individual neurons and the structure of the
connections between them. Two networks composed of identical neurons can perform
vastly different computations depending on how these neurons are interconnected.

In this chapter, we first introduce several methods of connecting populations of
spiking neurons, and describe how the connections between these neurons can be
represented mathematically. We then use these principles to construct and
simulate two of the more common architectures used in artificial neural
networks, fully connected and convolutional networks. Throughout this chapter,
the properties of the neurons and synapses are prescribed, and are held constant
during simulation. Methods for determining these properties through training are
introduced in [](#credit_assignment) and the chapters which follow.

```{note}
The examples in this chapter use the leaky integrate-and-fire ($\texttt{LIF}$)
neuron described in [](#sec:spk-nrn-lif), and are implemented using NumPy. While
many different neural and synaptic models can be used to construct an SNN, we
use a relatively simple set of dynamics in order to focus on the connectivity of
the network. The examples can be run sequentially with NumPy (version 1.20 or
newer) installed, and do not require any additional SNN software.
```

The remainder of this chapter is organized into the following sections:

- [](#sec:connections-in-snns)
- [](#sec:feedforward-snns)
- [](#sec:convolutional-snns)
