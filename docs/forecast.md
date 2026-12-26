# Forecast room · Can a model beat the base rate?

[Run the experiment](https://keitungleung.github.io/selected-projects/#forecast) · [Implementation](../web/learning.js) · [Tests](../tests/learning.test.cjs)

At week 36, Yori Velune leads the scout ranking with 79 points. The trained neural network gives the same artist a 37.5% probability of sustained audience lift. These numbers answer different questions. The ranking weights genre percentiles for a listening queue. The model learns how frequently a specific later outcome followed earlier patterns.

![A fitted neural network and editable evidence](images/forecast.png)

## Review a whole shortlist

The [A&R shortlist](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample) reads from the same fitted run as this workspace. It joins by observation week and artist ID. Changing the training seed or pass count in Forecast Room updates the run used on return. Changing a personal score or experimenting with an artist’s inputs leaves the original probabilities intact. [See the comparison method](scout.md#compare-listening-priority-with-predicted-growth).

## Make a forecast

1. Start at week 36. Change repeat listening or rising weeks and inspect the network and the closest historical profiles.
2. Enter a probability under **Beat the model**. Lock the guess and inspect the next eight weeks. The score compares your forecast with the original blended probability.
3. Open **Evaluate**. Set a review threshold, inspect false positives and misses, and download all model outputs including cases with incomplete follow-up. Compare weeks 20, 28 and 36.

A hit requires five of the eight later weeks to clear both 120% of the previous four-week median and that median plus 1,000 listeners. A missing future week removes the case from grading. A single observation can go against a well-calibrated forecast.

## Keep the test artists unseen

The simulation uses the same [recording checks](scout.md) as the radar. Each eligible act with a complete input window belongs to one of five fixed artist groups by index modulo five. For each group the trainer drops that group’s entire history, then keeps only earlier checkpoints whose outcomes were complete by the forecast week. At week 20 this leaves week 12. At week 36 it permits weeks 12, 20 and 28.

The eight inputs are momentum, repeat fans, saves, effective market count, listening outside the biggest song, rising weeks, log listener count and risk deductions. Each fold estimates means and standard deviations from its own training data. Standardized inputs are clipped at three standard deviations. IDs, names, outcomes and later weeks never enter that feature vector.

## Compare the approaches

- A neural network fits eight tanh hidden units and a sigmoid output. Full-batch gradient descent minimizes binary cross-entropy at a learning rate of 0.2. The default uses 60 passes and seed 41 with a separate offset per fold.
- A nearest-neighbor model keeps the closest historical appearance per artist by standardized Euclidean distance. The 15 closest distinct artists receive one vote each.
- The blend averages these probabilities. The baseline uses the fraction of successes in the training fold.

The Brier score averages squared error against binary outcomes. Smaller is better. The decision threshold affects the review queue and leaves probability errors unchanged.

| Test week | Graded / eligible | Training rate | Neighbors | Neural net | Blend |
| --- | ---: | ---: | ---: | ---: | ---: |
| 20 | 146 / 152 | 0.2361 | 0.2224 | 0.2209 | **0.2192** |
| 28 | 112 / 113 | **0.2057** | 0.2393 | 0.2410 | 0.2364 |
| 36 | 116 / 116 | 0.1966 | 0.1951 | **0.1819** | 0.1843 |

Week 28 is a useful failure. Both trained alternatives performed worse than the historical rate. Changing the seed or number of passes reuses these test cases. Any choice made after inspecting these scores would need fresh validation.

## Inspect a decision

The network diagram draws the fitted signals for the selected profile. Each layer uses its learned biases in addition to the displayed connections. The explanation evaluates all 256 subsets of eight inputs, replacing absent values with the fold’s training means. Exact single-reference Shapley values allocate the probability difference between that reference and the selected profile. Tests verify that the contributions sum to the difference.

Counterfactual edits can combine features that rarely co-occur. They illustrate sensitivity, with no causal interpretation. The example is a controlled simulation. It provides no evidence of real artist potential or recording availability. Training, inference and scoring all run locally in JavaScript.
