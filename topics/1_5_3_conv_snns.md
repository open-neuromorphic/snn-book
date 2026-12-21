(sec:convolutional-snns)=
# Building a Convolutional SNN

While fully connected SNNs provide a straightforward way to connect populations
of neurons, they can become inefficient when processing large, spatially
structured inputs such as images or event-based visual data. Convolutional SNNs
address this limitation by exploiting the spatial organization of the inputs, in
that a given neuron receives input from a small spatial region of the preceding
layer, and the same pattern of connectivity is used at multiple locations
[@lecun1998gradient]. In this section, we describe how such patterns of
connectivity are defined, and use them to construct a network using the same
neural model developed in [](#sec:snn-fully-connected).

The line orientation network in [](#sec:snn-fully-connected) was designed
using three sampled locations, and can fail if a line is translated away from
these locations. Here we extend the same classification task to an array of
pixels. Rather than specifying separate weights to detect lines at each
location, we use spatial filters which can be applied throughout the array.

## Spatially structured inputs and connectivity

Many types of sensory information have an inherent spatial structure. For
example, a conventional digital camera returns a two-dimensional array of
values, where each value describes the intensity of light received at a
corresponding pixel. If this image is encoded as spike trains, we could generate
a two-dimensional population of input neurons, where each neuron encodes the
intensity of one pixel. Similarly, an event-based camera directly provides
information about changes in the intensity of light at individual pixels over
time [@gallego2022event]. These events can be assigned to a corresponding
population of input neurons. If the events are binned into discrete timesteps,
we can represent this population using a two-dimensional array of spiking states
at each timestep, or multiple arrays if we wish to distinguish events
corresponding to increases and decreases in intensity.

When using a fully connected network to process these data, each two-dimensional
array of spiking states can be rearranged into a vector and provided as input to
the network. However, consider the case where we wish to detect a vertical line
in an image. To determine whether there is a vertical line in a given region of
the image, it is not necessary to process the activity of every input neuron,
but rather the activity of the neurons corresponding to pixels in that region.
Furthermore, if we wish to detect vertical lines throughout the image, we could
perform the same computation at each location in the image.

Suppose we have an input population of size $32\times32$, and we want to
generate a population of the same size which indicates the presence of a
particular feature at each location in the input. Using all-to-all connectivity
between these populations, the number of weights required to specify the
connectivity is $32^4=1{,}048{,}576$. If each neuron in the postsynaptic
population receives input from at most a $3\times3$ region in the presynaptic
population, the number of connections is at most $32^2\cdot9=9{,}216$, including
fewer connections near the boundaries of the input. If we additionally prescribe
that the relative weights of the connections are the same for all neurons in the
postsynaptic population, we only need to specify nine independent synaptic
parameters. It is this final constraint on the connectivity which distinguishes
a convolutional layer from a more general locally connected layer.

## Convolutional filters and receptive fields

In the context of sensory processing, the subset of sensory space over which a
stimulus can affect the activity of a neuron is referred to as its *receptive
field* [@hubel1962receptive]. For a population of neurons arranged on a
two-dimensional grid, we can define the receptive fields of neurons in the
subsequent layer by specifying a matrix of synaptic weights, referred to as a
**kernel** or **filter**. Consider a kernel $\mathbf{K}$ of size $3\times3$
defined as

```{math}
:label: eq:snn-kernel-example
\mathbf{K} = \begin{bmatrix}
-0.3 & 0.6 & -0.3\\
-0.3 & 0.6 & -0.3\\
-0.3 & 0.6 & -0.3
\end{bmatrix}.
```

We can use this kernel to define the connectivity between two populations of
neurons which have the same spatial organization. For a neuron in the
postsynaptic population, the weight of the synapse from the neuron at the same
location in the presynaptic population is defined by the central element of the
kernel. The weight of the synapse from the presynaptic neuron immediately above
this location is defined by the element above the center of the kernel, and so
on for each element in $\mathbf{K}$. This is repeated for every neuron in the
postsynaptic population.

For this particular kernel, a vertical column of active presynaptic neurons in
the center of a receptive field results in a large positive input to the
postsynaptic neuron. If all of the neurons in the receptive field are active,
the total input is zero, as the sum of the elements in $\mathbf{K}$ is zero.
Thus, the neuron receives excitation when a vertical line of activity is present
in its receptive field, but does not receive net excitation from uniform
activity throughout its receptive field (for locations away from the
boundaries).

We can define this structure of connectivity using a weight matrix as described
in [](#sec:snn-connecting), by assigning a value to each element of the matrix
based on the relative locations of the presynaptic and postsynaptic neurons.
However, it is more efficient to represent the connectivity using the kernel
directly, and apply the kernel to the presynaptic spiking states using a spatial
convolution operation [@lecun1998gradient; @nourse2023sns]. For a kernel of size
$k_h\times k_w$, the input to postsynaptic neuron $(r,c)$ is calculated as
follows (here we use zero-based indexing):

```{math}
:label: eq:snn-single-conv
I_{r,c}[t] = \sum_{a=0}^{k_h-1}\sum_{b=0}^{k_w-1}
K_{a,b} S_{rs_h+a-p_h,\,cs_w+b-p_w}[t],
```

where $s_h$ and $s_w$ are the vertical and horizontal *strides* of the kernel,
and $p_h$ and $p_w$ are the amounts of *padding* applied to the respective
dimensions of the input population. If an index into $S$ is outside of the range
of the input population, we set the corresponding value of $S$ to zero. Note
that the operation in Eq. {eq}`eq:snn-single-conv` is more formally referred to
as cross-correlation, as the kernel is not reversed in either dimension. This is
the operation typically referred to as convolution in deep learning software,
and is the convention we use throughout this chapter.

The size of the postsynaptic population is a function of the size of the
presynaptic population, the size of the kernel, and the stride and padding. For
an input population of size $H_\text{in}\times W_\text{in}$, the output
dimensions (assuming no dilation of the kernel) are

```{math}
:label: eq:snn-conv-shape
\begin{aligned}
H_\text{out} &= \left\lfloor\frac{H_\text{in}+2p_h-k_h}{s_h}\right\rfloor+1,\\
W_\text{out} &= \left\lfloor\frac{W_\text{in}+2p_w-k_w}{s_w}\right\rfloor+1.
\end{aligned}
```

The stride describes the distance by which the kernel is translated between
adjacent receptive fields. Setting both strides to one results in the receptive
fields of neighboring neurons being separated by a single location in the input
population. Increasing the stride results in fewer receptive fields and
therefore fewer postsynaptic neurons. Padding is useful when we wish to process
information near the edges of the input population, or when we wish to retain
the dimensions of the input population. For example, using a $3\times3$ kernel
with a stride of one and padding of one in each dimension results in the same
spatial dimensions for both populations.

Thus far, we have only used a single pattern of connectivity to process the
activity of the presynaptic population. In a typical convolutional network, we
are interested in detecting multiple different features at each location in the
input. For example, we could use two kernels to detect vertical and horizontal
lines of activity, respectively. Each kernel results in a separate
two-dimensional population of neurons, referred to as a *feature map* or
*channel*. The activity of a feature map corresponds to the locations in the
input at which a particular pattern of activity is present, as determined by the
corresponding kernel and the dynamics of the neurons.

When connecting a convolutional layer to another convolutional layer, the input
to the latter layer can itself consist of multiple channels. As such, each
output channel can receive inputs from all of the input channels, with a
different kernel for each combination of input and output channels. For
$C_\text{in}$ input channels and $C_\text{out}$ output channels, the kernels are
arranged into a four-dimensional tensor $\mathbf{K}$ of shape
$C_\text{out}\times C_\text{in}\times k_h\times k_w$. The input to a neuron in
output channel $q$ at location $(r,c)$ is

```{math}
:label: eq:snn-multi-conv
I_{q,r,c}[t] = \sum_{m=0}^{C_\text{in}-1}\sum_{a=0}^{k_h-1}\sum_{b=0}^{k_w-1}
K_{q,m,a,b} S_{m,\,rs_h+a-p_h,\,cs_w+b-p_w}[t].
```

For a standard convolutional layer, the number of independent synaptic weights
(excluding biases) is therefore $C_\text{out} C_\text{in} k_h k_w$. Note that
this number is independent of the spatial dimensions of the input and output
populations. While increasing the size of the input will increase the number of
neurons and the number of synaptic connections which are simulated, it will not
increase the number of synaptic parameters which must be determined when
training the network, provided that the other dimensions of the layer are held
constant.

```{exercise} Parameter count in a convolutional layer
:label: snn-exercise-conv

Consider a population of neurons with spatial dimensions $28\times28$ and two
input channels. We wish to construct a convolutional layer with eight output
channels, using $5\times5$ kernels, a stride of one, and padding of two in each
dimension. How many neurons are in the output population? How many independent
synaptic weights are required to specify the connectivity? How many would be
required if the same two populations were instead connected using all-to-all
connectivity?
```

```{solution} snn-exercise-conv
:label: snn-solution-conv
:class: dropdown

Using Eq. {eq}`eq:snn-conv-shape`, the spatial dimensions of the output
population are $28\times28$. As there are eight output channels, the number of
postsynaptic neurons is $8\cdot28\cdot28=6{,}272$. The number of independent
synaptic weights for the convolutional layer is $8\cdot2\cdot5\cdot5=400$. For
all-to-all connectivity between the input and output populations, the
corresponding number of weights is
$(2\cdot28\cdot28)(8\cdot28\cdot28)=9{,}834{,}496$.
```

## Implementing a convolutional layer

As was the case for the fully connected layer, we can separate the
implementation of a convolutional layer into the calculation of the synaptic
inputs and the calculation of the response of the neurons to these inputs. The
neural dynamics remain the same as in Eq. {eq}`eq:snn-lif`, with the only
difference being that the synaptic inputs are calculated using Eq.
{eq}`eq:snn-multi-conv` rather than Eq. {eq}`eq:snn-matrix-input`.

When simulating a convolutional SNN, it is useful to retain the spatial
organization of the populations of neurons in the data structures used for
simulation. We use the following convention for the representation of the input
spike trains and neural states:

For compactness, we use subscripts $i$ and $o$ in the following table to denote
the input and output dimensions, respectively (e.g., $C_i=C_\text{in}$ and
$C_o=C_\text{out}$).

| Quantity | Shape | Description |
|---|---|---|
| Input spike trains | $(T,B,C_i,H_i,W_i)$ | All timesteps and samples |
| Input at one timestep | $(B,C_i,H_i,W_i)$ | Presynaptic spikes |
| Kernel weights | $(C_o,C_i,k_h,k_w)$ | Synaptic parameters |
| Synaptic inputs | $(B,C_o,H_o,W_o)$ | Weighted input at one timestep |
| Membrane potentials | $(B,C_o,H_o,W_o)$ | Current neural states |
| Output spikes | $(B,C_o,H_o,W_o)$ | Output at one timestep |

Here, $T$ is the number of timesteps and $B$ is the number of independent
samples. It is not necessary to simulate all timesteps at once. At each
timestep, we take one slice of the input spike trains, calculate the synaptic
inputs to the layer, and update the membrane potentials retained from the
previous timestep. We first implement the convolution operation using NumPy. We
pad the spatial dimensions of the input with zeros, then use
`sliding_window_view` to obtain a view of each region of the input corresponding
to a receptive field. By retaining every `stride`th region in each spatial
dimension, we obtain an array of shape
$(B,C_\text{in},H_\text{out},W_\text{out},k_h,k_w)$. The weighted sum in Eq.
{eq}`eq:snn-multi-conv` can then be evaluated for all output neurons using
`np.einsum`, which multiplies the elements in each receptive field by the
corresponding kernel weights and sums over the input channels and the two
dimensions of the kernel. For simplicity, we use the same stride and padding in
both spatial dimensions.

```python
def conv2d(spk_in, K, stride=1, padding=0):
    """Calculate synaptic inputs for a 2D convolutional layer."""
    k_h, k_w = K.shape[-2:]
    padded = np.pad(spk_in,
                    ((0, 0), (0, 0), (padding, padding),
                     (padding, padding)),
                    mode='constant')
    windows = np.lib.stride_tricks.sliding_window_view(
        padded, (k_h, k_w), axis=(-2, -1))
    windows = windows[:, :, ::stride, ::stride, :, :]
    return np.einsum('bcrsij,ocij->bors', windows, K)
```

In the `einsum` expression, `b` denotes the sample in the batch, `c` and `o`
denote the input and output channels, `r` and `s` denote the spatial location of
the receptive field, and `i` and `j` denote the indices into the kernel. The
dimensions `c`, `i`, and `j` do not appear in the output expression, and are
therefore summed over. The resulting array has dimensions
$(B,C_\text{out},H_\text{out},W_\text{out})$. We then combine this function with
the `lif_step` function used for the fully connected network.

```python
def conv_step(spk_in, mem, K, stride=1, padding=0,
              beta=0.8, threshold=1.0):
    """Simulate a convolutional spiking layer for one timestep."""
    inp = conv2d(spk_in, K, stride=stride, padding=padding)
    if mem is None:
        mem = np.zeros_like(inp)
    return lif_step(mem, inp, beta, threshold)
```

Note that `lif_step` is independent of the shape of the membrane potential
tensor, as all of the operations performed within the function are element-wise.
In the case of the convolutional layer, each of these elements corresponds to a
neuron at a particular spatial location within a particular feature map. No
additional dynamics are required to simulate the convolutional layer.

As an example, we define a population of input neurons arranged in a $9\times9$
grid, and a postsynaptic population with two feature maps. We use the kernel in
Eq. {eq}`eq:snn-kernel-example` to detect vertical lines of activity in the
input, and its transpose to detect horizontal lines of activity.

```python
vertical = np.array([[-0.3, 0.6, -0.3],
                         [-0.3, 0.6, -0.3],
                         [-0.3, 0.6, -0.3]])
horizontal = vertical.T
K1 = np.stack([vertical, horizontal])[:, None, :, :]
# K1.shape = (2, 1, 3, 3)

image = np.zeros((1, 1, 9, 9))
image[0, 0, 1:8, 4] = 1
spk, mem = conv_step(image, None, K1, padding=1)
print(spk.shape)  # (1, 2, 9, 9)
```

The input to the network consists of a vertical line of active neurons. At a
location on the line where all three excitatory elements of the vertical kernel
correspond to active input neurons, the synaptic input is $1.8$, which is
sufficient to cause a spike in a neuron initially at rest. At locations
displaced horizontally from the line, the same feature map can instead receive
inhibitory input. The horizontal feature map responds differently to the same
stimulus, due to the different arrangement of its synaptic weights. While the
connectivity described by the kernels determines the spatial features which can
be detected by the neurons, the evolution of the membrane potential over time
determines how the neurons respond to these features when presented with spike
trains.

````{note} Filtering in space and time
In [](#sec:feedforward-snns), we saw that the linear integration component
of the IF and LIF models (see [](#chapter:point-neurons) and
[](#sec:spk-nrn-lif)) can be represented using a temporal convolution. Let
$\mathcal{C}_{\mathbf{K}}$ denote the spatial connectivity operation in
Eq. {eq}`eq:snn-multi-conv`. With a common decay factor $\beta$ and fixed
weights, spatial filtering and linear temporal filtering can be interchanged:

```{math}
:label: eq:snn-spatiotemporal
\begin{aligned}
(\kappa * I)[t]
&= \sum_{k=0}^{t} \beta^k
    \mathcal{C}_{\mathbf{K}}(\mathbf{S}_\text{in}[t-k])\\
&= \mathcal{C}_{\mathbf{K}}\left(
    \sum_{k=0}^{t} \beta^k \mathbf{S}_\text{in}[t-k]\right).
\end{aligned}
```

Thus, the input-driven contribution to the membrane potential can be viewed
as a separable spatio-temporal filter, with an effective kernel given by
$\beta^k K_{q,m,a,b}$. The spatial kernel determines which patterns of activity
contribute to the membrane potential, and the temporal kernel determines how
long their contributions persist. The reset contribution from the neuron's
own previous spikes must still be included, and the threshold is nonlinear.
Consequently, the full spiking layer is not equivalent to a single linear
spatio-temporal convolution. Nor does this separability generally hold for
conductance-based dynamics or for arbitrary heterogeneous temporal kernels.

This perspective can be useful when designing networks for time-varying
sensory signals, as it allows us to describe the spatial and temporal
properties of the features to which neurons respond. For a more general
framework for designing spatio-temporal receptive fields in SNNs, see
[@pedersen2025covariant].
````

## Constructing a complete convolutional SNN

As with fully connected layers, the spikes generated by one convolutional layer
can be used as the input to another. Typically, as information propagates
through successive convolutional layers, the spatial region of the original
input which can affect a given neuron increases in size. For example, if we
construct two convolutional layers in series using $3\times3$ kernels and
strides of one, each neuron in the second layer can receive information from a
$5\times5$ region of the input population (away from the boundaries). While
neurons in the first layer may detect a relatively simple feature such as a
vertical line of activity, a neuron in the second layer could receive
information from multiple neurons in the first layer to detect a more complex
feature, such as the intersection of multiple lines.

In addition to convolutional layers, there are other operations which are
commonly used in convolutional networks. One of these is referred to as
*pooling* [@lecun1998gradient], which reduces the spatial dimensions of a
population of neurons while retaining some information about the activity of the
neurons. In max pooling, a region of the input population is reduced to a single
value corresponding to the maximum value within the region. If the input
consists of binary spikes, then max pooling returns a value of $1$ if any neuron
in the region spikes at the current timestep, and $0$ otherwise. Average pooling
returns the mean of the values in the region, which for spikes represents the
fraction of neurons in that region which are active. Unlike max pooling, the
output of average pooling is not generally binary, although it can still be used
to generate synaptic inputs to a population of spiking neurons. Pooling can be
used to reduce the number of neurons which project to subsequent layers, and can
decrease the sensitivity of the network to small translations of features in the
input. Pooling itself need not have any neural dynamics or trainable parameters.

For our final example, we construct a convolutional SNN to classify the
orientation of a line. We use the two kernels defined in the previous example
for the first layer. For the second convolutional layer, we use two output
channels. Each receives excitatory input from a local region of the feature
map of the same orientation in the preceding layer. The connections between
different channels have weights of zero. Thus, we integrate evidence for the
presence of a line in a larger spatial region, without discarding information
about its orientation.

We apply max pooling after this second layer with a kernel size and stride of
two, and rearrange the pooled feature maps into a vector. The fully connected
output layer then receives input from this vector. The first output neuron
receives excitation from the vertical feature map, and the second from the
horizontal feature map, regardless of the position of activity within each
map. As in [](#sec:snn-fully-connected), we classify the input based on the
spike counts of the two output neurons.

For this example, we retain the spatial dimensions of the input in both
convolutional layers by padding the input with zeros. The sizes of the layers
and the number of weights in each tensor (including zeros) are given below.

| Layer | Output shape per sample | Weight entries |
|---|---|---:|
| Input | $1\times9\times9$ | -- |
| Convolution + LIF | $2\times9\times9$ | 18 |
| Convolution + LIF | $2\times9\times9$ | 36 |
| Max pooling | $2\times4\times4$ | 0 |
| Flatten | $32$ | 0 |
| Fully connected + LIF | $2$ | 64 |

Because the input to the pooling operation has an odd number of rows and
columns, pooling with a kernel size and stride of two discards the last row
and column (using the default floor convention). For an application in which
this is undesired, padding or different pooling parameters could be used.
The weights in the second convolution and the output layer are prescribed
here. If their zero connections are retained as structural constraints during
training, there would be fewer independently adjustable weights than the
number of entries listed in the table.

We simulate the network in response to two different spatial patterns of
input activity, a vertical line and a horizontal line. In order to observe
how temporal integration occurs within the convolutional layers, we present
each line at every other timestep for three presentations. We reset the
network between the two independent simulations, as we did for the fully
connected classifier.

We can implement max pooling using the same sliding window operation as for
convolution. Rather than multiplying each region by a kernel, we take the
maximum value over the last two dimensions of the array of windows.

```python
def max_pool2d(spikes, kernel_size=2, stride=2):
    """Reduce each spatial region to its maximum value."""
    windows = np.lib.stride_tricks.sliding_window_view(
        spikes, (kernel_size, kernel_size), axis=(-2, -1))
    windows = windows[:, :, ::stride, ::stride, :, :]
    return windows.max(axis=(-2, -1))
```

Using this function, we can simulate the complete network as follows:

```python
K2 = np.zeros((2, 2, 3, 3))
K2[0, 0] = 0.5
K2[1, 1] = 0.5
W_out = np.zeros((2, 32))
W_out[0, :16] = 0.15
W_out[1, 16:] = 0.15

T = 8
x_vertical = np.zeros((T, 1, 1, 9, 9))
x_horizontal = np.zeros_like(x_vertical)
x_vertical[0:6:2, 0, 0, 1:8, 2] = 1
x_horizontal[0:6:2, 0, 0, 5, 1:8] = 1

def simulate_conv(x_conv, beta=0.8):
    """Simulate one sequence from rest, retaining the spike histories."""
    mem1, mem2 = None, None
    mem_out = np.zeros((x_conv.shape[1], 2))
    conv1_history, conv2_history, out_history = [], [], []
    for spk_in in x_conv:
        spk1, mem1 = conv_step(spk_in, mem1, K1, padding=1, beta=beta)
        spk2, mem2 = conv_step(spk1, mem2, K2, padding=1, beta=beta)
        pooled = max_pool2d(spk2, kernel_size=2, stride=2)
        flat = pooled.reshape(pooled.shape[0], -1)
        spk_out, mem_out = lif_step(mem_out, flat @ W_out.T, beta=beta)
        conv1_history.append(spk1)
        conv2_history.append(spk2)
        out_history.append(spk_out)
    return tuple(np.stack(h) for h in
                 (conv1_history, conv2_history, out_history))

labels = ["vertical", "horizontal"]
for x_conv in (x_vertical, x_horizontal):
    conv1_history, conv2_history, out_history = simulate_conv(x_conv)
    counts = out_history.sum(axis=0)[0]
    if counts[0] == counts[1]:
        prediction = "undetermined"
    else:
        prediction = labels[np.argmax(counts)]
    print(counts, prediction)
```

The network produces output spike counts of `[4., 0.]` and `[0., 4.]` for the
vertical and horizontal lines, respectively, and therefore correctly
classifies both prescribed inputs. In contrast to the fully connected example,
the input is not restricted to the same three sampled locations.

We can quantify the activity within each feature map by summing the spikes
across both time and space. For each independent simulation, we calculate the
number of spikes generated by each of the two feature maps in both layers.

```python
for x_conv in (x_vertical, x_horizontal):
    conv1_history, conv2_history, out_history = simulate_conv(x_conv)
    print(conv1_history.sum(axis=(0, 1, 3, 4)))
    print(conv2_history.sum(axis=(0, 1, 3, 4)))
```

For the vertical line, the first layer generates `[28., 0.]` spikes and the
second `[93., 0.]`. The horizontal line instead produces `[0., 28.]` and
`[0., 93.]`. The first layer detects local features, and the second layer
integrates activity over a larger region of each feature map. The pooling
operation reduces the resolution of this representation. Finally, the fully
connected output layer combines the activity from each pooled feature map to
produce a spike train which indicates the orientation of the line.

This network can detect lines at multiple locations using the same kernels.
However, it is not strictly invariant to translations, due in part to the
finite extent of the input and the pooling operation. Nor have we established
that it can classify images containing multiple lines or noisy inputs. The
parameters have been selected by hand for this particular demonstration.

```{exercise} Translating a line
:label: snn-exercise-translation

Move the vertical line from column 2 to column 6 by changing the index in
`x_vertical`. Simulate this input from rest. Does the predicted orientation
change? Do the output spike counts necessarily remain the same when the line
is placed at other locations, such as near a boundary?
```

```{solution} snn-exercise-translation
:label: snn-solution-translation
:class: dropdown

The same vertical kernel is applied at every location, so the translated line
can still excite the vertical feature map. Moving the line to column 6 in
this example retains the vertical prediction. The output spike counts need
not be invariant to arbitrary translations, since the region of active
neurons retained by pooling can depend on the location of the feature.
```

```{exercise} Temporal dynamics of a convolutional SNN
:label: snn-exercise-temporal-conv

Modify `x_vertical` such that the vertical line is presented for three
consecutive timesteps rather than every other timestep.
Retain the same total number of input spikes and simulate the network from rest.
Are the spike counts of the neurons necessarily the same as in the original
simulation? How would setting $\beta=0$ change your result?
```

```{solution} snn-exercise-temporal-conv
:label: snn-solution-temporal-conv
:class: dropdown

With a nonzero value of $\beta$, the membrane potential of each neuron decays
between input spikes. Presenting the same number of spikes at shorter intervals
can result in a different amount of temporal summation, and thus in a different
output spike train and potentially a different spike count. Reset by subtraction
also affects the response to successive inputs. If $\beta=0$ in every layer,
there is no dependence of the state prior to thresholding on the state at the
preceding timestep. In the network simulated here, the response at any timestep
is then a function of the input at that timestep alone. Moving the three
presentations of an identical input pattern closer together would change the
timing of the output spikes, but not their total number over the same simulation
interval.
```

## Common properties of spiking neural networks

The fully connected and convolutional networks we have constructed differ in
their spatial connectivity, but share several properties which will become
important when we consider how to train them. First, their behavior is a
function of time. Even in a feedforward architecture, the state of a neuron
can depend on input spikes which occurred several timesteps earlier. As such,
the response of a neuron to a spike is not necessarily the same on each
occasion that the spike is received. This makes it necessary to consider not
only how activity propagates through the layers of a network, but also how
this activity evolves over time.

Second, the information passed between spiking layers consists of discrete
events. At a given timestep, only a subset of neurons may generate spikes.
To quantify the fraction of neurons which are active, averaged over the
simulation, we can calculate the spike density $d$ of a layer of $N$ neurons:

```{math}
:label: eq:snn-spike-density
d = \frac{1}{TN}\sum_{t=0}^{T-1}\sum_{i=1}^{N} S_i[t].
```

This quantity is between zero and one, and differs from the total number of
spikes generated by the layer, in that it accounts for both the size of the
population and the duration of the simulation. For a fixed timestep, the
population-averaged firing rate is $d/\Delta t$. For example, we can calculate
the spike density of each population in the convolutional classifier when a
vertical line is presented:

```python
conv1_history, conv2_history, out_history = simulate_conv(x_vertical)
for history in (x_vertical, conv1_history, conv2_history, out_history):
    print(round(history.mean(), 3))
```

The densities of the input, first convolutional layer, second convolutional
layer, and output layer are approximately $0.032$, $0.022$, $0.072$, and
$0.250$, respectively. While some features are suppressed as activity
propagates through the network, spiking activity does not necessarily become
sparser with each successive layer. The total number of spikes and the
fraction of active neurons can also vary in different ways, especially when
the sizes of the layers differ.

A network in which very few neurons generate spikes may fail to convey
information to subsequent layers. Conversely, a network in which many neurons
spike frequently may have a large computational cost on event-driven hardware,
and may be unable to discriminate between different input patterns if its
neurons are saturated. The properties of synapses, thresholds, time constants,
and input encoding all affect how activity propagates through an SNN. When
training an SNN, we can incorporate additional terms into the loss function to
encourage a desired level of spiking activity [@zenke2021remarkable]. This is
one example of how the method used to train a network can determine not only
what function it performs, but also how it performs that function.

```{exercise} Comparing spike density and spike count
:label: snn-exercise-density

Calculate the total number of spikes and the spike density of each of the
four populations in the preceding example. Which population has the largest
number of spikes? Which has the greatest fraction of active neurons, averaged
over time?
```

```{solution} snn-exercise-density
:label: snn-solution-density
:class: dropdown

The input, first convolutional layer, second convolutional layer, and output
layer generate 21, 28, 93, and 4 spikes, respectively. The second convolutional
layer generates the largest number of spikes. The output layer has the
highest spike density, despite generating the fewest spikes, because it
contains only two neurons.
```

## Chapter summary

Spiking neural networks combine the dynamics of individual spiking neurons with
structured synaptic connectivity to perform computations over space and time. In
this chapter, we described how the connectivity of an SNN can be defined by
matrices of synaptic weights, and how certain structures of connectivity can
reduce the number of synaptic parameters needed to define a network. We used
these principles to construct and simulate fully connected and convolutional
SNNs. Although these architectures differ in their spatial organization and the
methods used to calculate the synaptic inputs, the dynamics of the neurons can
remain the same. In both cases, the behavior of the network depends on not only
the current spiking states of the neurons in the input layer, but also the
states of the neurons at previous timesteps.

In the examples presented here, all of the parameters of the network were
specified prior to simulation. For small networks which perform relatively
simple computations, it may be possible to determine the appropriate parameters
of the network by hand. However, as the size of the network and the complexity
of the desired behavior increase, this becomes increasingly difficult. In
[](#credit_assignment), we consider how the behavior of an SNN can be used to
determine which parameters of the network should be adjusted in order to achieve
some desired behavior. In @training, we will describe several methods for doing
so.

## Further reading

- [@gerstner2014neuronal] provides a comprehensive description of neuron and
  synapse models, including the Spike Response Model and the interpretation
  of neuronal dynamics in terms of temporal filters.
- [@lecun1998gradient] describes the use of convolutional neural networks for
  document recognition, and provides historical context for spatial weight
  sharing and hierarchical feature extraction.
- [@pedersen2025covariant] develops a framework for designing spatio-temporal
  receptive fields in SNNs.
- [@gallego2022event] surveys event-based vision and the processing of spatially
  organized streams of asynchronous events.
- [@neftci2019surrogate] introduces the use of surrogate gradients to train
  SNNs, and provides a transition from the forward dynamics considered here
  to gradient-based optimization.