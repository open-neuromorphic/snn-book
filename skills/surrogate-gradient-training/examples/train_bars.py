"""Quickstart: train a two-layer LIF spiking neural network with surrogate
gradients + BPTT -- numpy only, on a synthetic 4-class "bars" dataset, so
no MNIST download is needed.

Run:
    python skills/surrogate-gradient-training/examples/train_bars.py

Expected (seed fixed): loss decreases and test accuracy reaches >= 0.90 within
~30 epochs; saves train_bars.png next to this script. For the book's MNIST
version (784-1000-10, T=25) see topics/2_2_surrogate_gradients.md -- swap
make_bars() for real data.
"""
import os

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)
IN_DIM, HIDDEN, OUT_DIM = 64, 64, 4   # 8x8 images; 4 classes: h-bar, v-bar, \, /
T, BETA, THR = 10, 0.9, 1.0          # time steps, membrane decay, threshold
LR, BATCH, EPOCHS = 5e-3, 64, 30


def make_bars(n):
    """4 classes on 8x8 grids (horizontal row, vertical col, diag \\, diag /) + noise."""
    x = np.zeros((n, IN_DIM))
    y = rng.integers(0, OUT_DIM, n)
    for i in range(n):
        img = np.zeros((8, 8))
        if y[i] == 0:
            img[rng.integers(8), :] = 1.0
        elif y[i] == 1:
            img[:, rng.integers(8)] = 1.0
        elif y[i] == 2:
            np.fill_diagonal(img, 1.0)
        else:
            np.fill_diagonal(np.fliplr(img), 1.0)
        img += rng.normal(0.0, 0.1, img.shape)
        x[i] = img.ravel()
    return x, y


def softmax(x):
    e_x = np.exp(x - np.max(x, axis=-1, keepdims=True))
    return e_x / e_x.sum(axis=-1, keepdims=True)


def cross_entropy_loss(logits, targets):
    probs = softmax(logits)
    batch_size = logits.shape[0]
    loss = -np.log(probs[np.arange(batch_size), targets] + 1e-8).mean()
    d_logits = probs.copy()
    d_logits[np.arange(batch_size), targets] -= 1.0
    d_logits /= batch_size
    return loss, d_logits


def forward(x, W1, W2, beta, threshold, num_steps):
    """Simulate the SNN for num_steps, recording states for the backward pass."""
    batch_size = x.shape[0]
    mem1 = np.zeros((batch_size, HIDDEN))
    spk1 = np.zeros((batch_size, HIDDEN))
    mem2 = np.zeros((batch_size, OUT_DIM))
    spk2 = np.zeros((batch_size, OUT_DIM))
    mem1_rec, spk1_rec, mem2_rec, spk2_rec = [], [], [], []
    for _ in range(num_steps):
        cur1 = x @ W1
        mem1 = beta * mem1 + cur1 - spk1 * threshold
        spk1 = (mem1 > threshold).astype(np.float64)
        cur2 = spk1 @ W2
        mem2 = beta * mem2 + cur2 - spk2 * threshold
        spk2 = (mem2 > threshold).astype(np.float64)
        mem1_rec.append(mem1)
        spk1_rec.append(spk1)
        mem2_rec.append(mem2)
        spk2_rec.append(spk2)
    return {
        "x": x,
        "mem1": np.stack(mem1_rec),
        "spk1": np.stack(spk1_rec),
        "mem2": np.stack(mem2_rec),
        "spk2": np.stack(spk2_rec),
    }


def backward(cache, targets, W1, W2, beta, threshold, num_steps):
    """BPTT with the arctangent surrogate in place of the Heaviside derivative."""
    mem1_rec, spk1_rec, mem2_rec = cache["mem1"], cache["spk1"], cache["mem2"]
    x = cache["x"]
    dW1 = np.zeros_like(W1)
    dW2 = np.zeros_like(W2)
    total_loss = 0.0
    d_mem2_future = np.zeros_like(mem2_rec[0])
    d_mem1_future = np.zeros_like(mem1_rec[0])
    for t in reversed(range(num_steps)):
        loss_t, d_logits = cross_entropy_loss(mem2_rec[t], targets)
        total_loss += loss_t
        d_mem2 = d_logits + d_mem2_future
        v2 = mem2_rec[t] - threshold
        sg2 = 1.0 / (np.pi * (1 + (np.pi * v2) ** 2))  # arctangent surrogate
        d_spk2 = d_mem2 * sg2  # not used further here, but would be for deeper nets
        dW2 += spk1_rec[t].T @ d_mem2
        d_spk1_from_layer2 = d_mem2 @ W2.T
        v1 = mem1_rec[t] - threshold
        sg1 = 1.0 / (np.pi * (1 + (np.pi * v1) ** 2))
        d_mem1 = d_spk1_from_layer2 * sg1 + d_mem1_future
        dW1 += x.T @ d_mem1
        d_mem2_future = d_mem2 * beta
        d_mem1_future = d_mem1 * beta
    return dW1, dW2, total_loss


def evaluate(x, y, W1, W2, beta, threshold, num_steps):
    """Rate coding: predict the class of the output neuron with the most spikes."""
    cache = forward(x, W1, W2, beta, threshold, num_steps)
    spike_counts = cache["spk2"].sum(axis=0)  # (N, OUT_DIM)
    return (spike_counts.argmax(axis=1) == y).mean()


def main():
    xtr, ytr = make_bars(512)
    xte, yte = make_bars(128)
    W1 = rng.standard_normal((IN_DIM, HIDDEN)) * np.sqrt(2.0 / IN_DIM)
    W2 = rng.standard_normal((HIDDEN, OUT_DIM)) * np.sqrt(2.0 / HIDDEN)
    losses, accs, acc_epochs = [], [], []
    for epoch in range(EPOCHS):
        perm = rng.permutation(len(xtr))
        for i in range(0, len(xtr), BATCH):
            xb, yb = xtr[perm[i:i + BATCH]], ytr[perm[i:i + BATCH]]
            cache = forward(xb, W1, W2, BETA, THR, T)
            dW1, dW2, loss = backward(cache, yb, W1, W2, BETA, THR, T)
            W1 -= LR * dW1
            W2 -= LR * dW2
            losses.append(loss)
        if epoch % 5 == 0 or epoch == EPOCHS - 1:
            acc = evaluate(xte, yte, W1, W2, BETA, THR, T)
            accs.append(acc)
            acc_epochs.append(epoch)
            print(f"epoch {epoch:3d}: loss {np.mean(losses[-8:]):.3f}  test acc {acc:.3f}")

    fig, axes = plt.subplots(1, 2, figsize=(10, 4))
    axes[0].plot(losses)
    axes[0].set_xlabel("batch")
    axes[0].set_ylabel("loss (CE on membrane, summed over time)")
    axes[1].plot(acc_epochs, accs, "o-")
    axes[1].set_xlabel("epoch")
    axes[1].set_ylabel("test accuracy")
    axes[1].set_ylim(0, 1)
    fig.tight_layout()
    out = os.path.join(os.path.dirname(__file__), "train_bars.png")
    fig.savefig(out)
    print(f"final test accuracy: {accs[-1]:.3f}")
    print(f"plot saved to {out}")


if __name__ == "__main__":
    main()
