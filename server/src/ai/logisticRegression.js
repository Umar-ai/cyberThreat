const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** Logistic regression trained with gradient descent and L2 regularisation. */
export function trainLogistic(X, y, { epochs = 800, rate = 0.5, l2 = 0.002 } = {}) {
  const w = new Array(X[0].length).fill(0);
  let b = 0;
  for (let e = 0; e < epochs; e++) {
    const gw = new Array(w.length).fill(0);
    let gb = 0;
    X.forEach((x, i) => {
      const err = sigmoid(x.reduce((s, v, j) => s + v * w[j], b)) - y[i];
      x.forEach((v, j) => (gw[j] += err * v));
      gb += err;
    });
    w.forEach((_, j) => (w[j] -= rate * (gw[j] / X.length + l2 * w[j])));
    b -= (rate * gb) / X.length;
  }
  return (x) => sigmoid(x.reduce((s, v, j) => s + v * w[j], b));
}
