# Selected projects

I went to music school and somehow ended up pricing used excavators.

The same problem kept turning up in both jobs. An excavator can come back to auction under a different lot number. A song can go viral under a different title. Before I put a price on either one, I want to know exactly what I’m looking at.

## Auction Desk

**Would you pay ¥3 million for this excavator?** Five comparable machines sold for a median of ¥3.24 million. I’d still walk away if the repairs cost another HK$15,000.

[![Auction Desk walkthrough showing a repeat listing, five comparable sales and a repair bill that changes the bid](auction-desk/preview.gif)](auction-desk/walkthrough.mp4)

[48-second video](auction-desk/walkthrough.mp4) · [Interactive example](auction-desk/index.html) · [Calculation tests](auction-desk/check.cjs)

I built Auction Desk for buyers at Japanese machinery auctions. My first question was how often the same machine turned up twice. Without a check on the serial number, the excavator I was trying to buy could end up as its own comparable.

To try it, download [the HTML file](https://raw.githubusercontent.com/keitungleung/selected-projects/main/auction-desk/index.html) and open it in a browser. Everything runs offline.

| Change one input | What happens |
| --- | --- |
| Open **Matches → Excluded** | The target itself, an older repeat and an unsold listing each have their own reason for exclusion. |
| Change **1,200 h** to **1,850 h** | Too few machines qualify. The estimate disappears. |
| Reset and add **HK$15,000** in repairs | The maximum bid falls from ¥3.18 million to ¥2.89 million. Comparable sale prices stay the same. |

I designed the matching rules, the tests for when to withhold a price and the bidding workflow. I used AI to help write the code. The full system also adjusts for market movement and tests estimates against later auctions. This example uses a small, fixed set of invented sales so you can check the math by hand.

## Music and research tools

### [Artist discovery and catalog radar](music/radar.py)

I built tools for finding independent artists and spotting older recordings making a comeback. One tricky case was a song that looked like a breakout every December. Here, two songs have the same recent plays. Their numbers from last year tell two different stories.

### [Royalty statement reconciliation](music/statements.py)

I worked on pipelines that brought statements from four music services together. A missing file can look like a bad month. In this example, receipts look 20% lower until the fourth file arrives. The month actually finished 4% up. You can follow each payment back to its source and see what happens when two services reuse the same track number.

### [Recording checks and royalty pricing](music/recording.py)

I’m researching songs that find an audience in China years after release. Here I use a fictional recording to show why matching a translated title alone is risky. Try the simplified title, traditional title and pinyin. One post credits a different artist. Another is a piano cover.

A separate calculation values a five-year share of recording income. Would I pay $8,000? With flat annual income the example gives $9,477 in present value. With a 15% annual decline it gives $6,158. Both scenarios start from a stated payment amount. Video views never enter the calculation.

### [A private knowledge base for AI tools](research/context.py)

I built a way to carry project history between AI tools. The part I care about most is what gets left out. In this small example, withdrawing a note also stops an older, previously approved draft from slipping back into a session. Each included note carries its source and revision.

## Run the examples

These are simplified public demonstrations of work I’ve done. I made up the data and rewrote the examples for this collection. They contain no original company code or private records.

Use Python 3.10+ and Node.js 18+ from the repository root. No packages, API keys or network connection are needed.

```sh
node auction-desk/check.cjs
python3 music/radar.py
python3 music/statements.py
python3 music/recording.py
python3 research/context.py
python3 -m unittest -v
```
