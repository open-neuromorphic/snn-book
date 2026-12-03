(snn)=
# What is a Spiking Neural Network?

```{draft}
```

Previously, we saw how spiking neurons approximate the behavior of biological
neurons by integrating incoming signals and generating spike trains. By
connecting multiple spiking neurons, we can construct
{term}`Spiking Neural Networks, or SNNs <SNN>`, which can perform functions such
as recognizing patterns in sensory data and controlling the movement of a robot.
The behavior of an SNN is a function of both the dynamics of its individual
neurons and the structure of the connections between them.

As a motivating example, suppose we wish to construct a network which determines
whether a line in an image is oriented vertically or horizontally. We first
consider a greatly simplified sensor consisting of three sampled locations in an
image. We select two locations along the expected vertical line and one along
the expected horizontal line, such that the two lines do not activate any of the
same sensors. For example, in a nine-by-nine array with zero-based indexing,
we could sample pixels at (row, column) locations (1, 2), (5, 6), and (7, 2).
A vertical line in column 2 activates the first and third sensors, whereas a
horizontal line in row 5 activates only the second sensor. Each sensor generates
spikes when a line is present at its
location. We connect these three input signals to a population of two spiking
neurons (the hidden layer), which in turn project to two spiking neurons (the
output layer). We assign the first output neuron to the vertical line and the
second to the horizontal line, and determine the orientation of the line based
on which output neuron generates more spikes.

Why use a network of neurons rather than a single neuron? A single spiking
neuron can integrate a weighted combination of its inputs over time and generate
spikes in response to that combination. By connecting multiple neurons, we can
use different neurons to detect different features of the input, and combine
these features to produce a more complex response. In our example, the hidden
neurons can respond preferentially to different patterns of sensor activity, and
the output neurons can integrate their responses over time to identify the
orientation of the line. This small network will serve as an example throughout
the chapter. While a single neuron could discriminate these two prescribed
patterns, the layered network illustrates how more complex feature detectors
can be combined when we extend the task.

We first describe the synaptic connections which allow us to construct the
example network, and then implement its dynamics as a **fully connected SNN**.
We subsequently consider how we can extend this same task to a full array of
pixels, such that the location of the line need not be known in advance. To do
so, we construct a **convolutional SNN**, in which the same pattern of synaptic
weights is used at multiple locations in the input. Throughout the chapter we
specify the weights by hand, in order to focus on the forward dynamics of the
network. Methods for determining these parameters through training are
introduced in @training.

```{note}
The examples in this chapter use the Leaky Integrate-and-Fire ($\texttt{LIF}$)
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
