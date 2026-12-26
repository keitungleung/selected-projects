# Sync clearance · Which permission blocks a placement?

A fictional film requests six months in Dune, starting in month five. The recording MX-006-0 has its own master and work. Following two samples and one further dependency brings the total to eight rights records. Two signatures are waiting, one on MX-002-2 and the other on WK-001.

![A sync request and the underlying master and work claims](images/sync.png)

## Follow the dependency graph

[The registry](../fieldwork/rights.py) contains 288 recordings and 96 underlying works. Each node records one or more claims in basis points, with separate owner, media, territory, consent and interval fields. This is a fictional policy simulation. It cannot authorize real usage.

The [decision engine](../web/music.js) walks from the selected master to its work and any sampled masters, recursively. The active recursion stack detects cycles. A separate visited set ensures that multiple paths to one work do not double count its shares.

For a pass, every reachable node must have exactly 10,000 basis points in valid claims. Every claim must cover the requested medium, each market, and the whole usage period. A grant with first month 4 and exclusive end 16 covers months 4 through 15. Extending the request by a month can change the outcome.

## Test the value of one missing document

At the initial settings, 171 masters pass out of 288. **Assume signatures** changes waiting consents to hypothetical approvals. It lifts the count to 252 and clears the selected example. It cannot resolve overclaims, grant new markets, extend a term, or supply a missing asset. Try switching to all markets to see the difference.

The alternative queue evaluates all versions under the same request. Export the decision memo for a trace of every checked node, its parent, the grant references and unresolved issues. The memo preserves the hypothetical flag. The [tests](../tests/music.test.cjs) verify that no other blocker disappears when signatures are assumed.

[Recording matcher](identity.md) · [Back to Fieldwork](../README.md)
