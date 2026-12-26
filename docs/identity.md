# Recording matcher · Which version earned the payment?

A statement calls a recording *Apricot Relay*. The catalog has an original, an acoustic version and a club edit. The title and performer agree on all three. If the duration and version are missing, the strongest evidence may be that the system **cannot tell them apart**.

![Metadata queue and ranked master candidates](images/identity.png)

## Separate retrieval, scoring and review

[The feed generator](../fieldwork/identity.py) creates 288 observations across 96 songs. Defects include changed punctuation, missing fields, a credit outside the catalog and a stale recording ID attached to another version. The correct answer is stored separately for evaluation.

Build three indexes on normalized recording code, title and artist. Take the union of candidates sharing at least one key. This avoids an exhaustive comparison but can miss a recording when every key is corrupted. Unicode decomposition, case folding and punctuation removal handle simple variations. The best three candidates go to the browser.

| Evidence | Available points |
| --- | ---: |
| Title similarity | 34 |
| Artist similarity | 26 |
| Same version | 18 |
| Duration proximity | 12 |
| Recording code | 10 |

String scores use sequence similarity. Duration starts at twelve points and loses one per second of difference. A contradictory supplied identifier or version, a duration gap over ten seconds, artist similarity below 0.65 when supplied or title similarity below 0.70 blocks a link. Low scores and narrow margins between viable candidates require review.

## Make the cost of a forced match visible

| Minimum / lead | Linked | Incorrect | Recall on 236 known masters |
| --- | ---: | ---: | ---: |
| 84 / 8 | 125 | 0 | 53.0% |
| 55 / 8 | 158 | 0 | 66.9% |
| 55 / 0 | 210 | 34 | 74.6% |

The reference setting leaves 85 review cases, 52 hard conflicts and 26 empty candidate sets. Its high precision comes from conservative rules on these particular synthetic defects. The zero-gap setting accepts tied candidates in code order and makes 34 false links. This is an evaluation fixture, with no generalization claim.

Review a row, reveal the known answer, undo a choice or export the complete decision table. Explicit decisions survive threshold changes for this session. A blocked candidate cannot be confirmed manually. A confirmed version links directly to [sync clearance](sync.md). The [royalty ledger](ledger.md) shows the common catalog entry, without version-level attribution.

[Decision logic](../web/music.js) · [Back to Fieldwork](../README.md)
