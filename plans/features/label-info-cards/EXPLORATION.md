# Exploration: labels become info cards (`label-info-cards`)

Parked 2026-12-25 at Vijay's request ("so that we do not loose that"). Comes after [`text-labels`](../text-labels/DESIGN.md), which cleans up the labels first.

## Idea
Tap an X-Ray label and a card opens that explains why this body part matters. It works like the animal cards: text in the middle, quiz "?" at the left, Kame at the right. The bluefin tuna is first.

## Settled decisions (Vijay)
- **Three short paragraphs, no headings:** "The <organ> …", "Normally, …", "In <animal>, …" (2026-12-24).
- **The five tuna texts below are approved** (2026-12-24, "much better. i like it").
- **After `text-labels`, in a spec of its own** (2026-12-25): the labels have to stay in place long enough to tap.
- Cards for the top bar vitals (O₂, heart rate) are nice to have.

## Rejected paths
- Headings such as "What it does / Normally / This animal".
- Building the cards together with the label clean-up.

## Open questions
- Suggested by Claude, not agreed: the dive pauses while a card is open; the card sits at the bottom, clear of the animal; each label gets a tap area of 44 px and a small hint that it can be tapped.
- What happens when a label's turn ends while its card is open?
- Which animals come after the tuna, and do labels that are not organs get cards too?
- Do the rows that `text-labels` moves into panels (such as the iguana's salt gland) get cards as well?

## Tuna cards
The correct quiz answer is in bold.

**1. Rete.** The rete is a net of tiny blood vessels that saves heat. Warm blood leaving the muscles passes its heat to cold blood coming in. / Normally, fish lose that heat through their gills, so their bodies are about as warm as the water. / In large adult bluefin tuna, the swimming muscles stay up to 10–20°C warmer than the water. Warm muscles keep working on hunts in cold, deep water.
*Quiz:* How does a bluefin keep its swimming muscles warm? It rests in the sun · **Warm blood heats the cold blood coming in** · It has a thick layer of fur · It swallows warm water

**2. Hydraulic 2nd dorsal.** The second dorsal fin helps with steering, together with the matching fin below. / Normally, fish move their fins with small muscles attached to the fin rays. / In tuna, muscles also push lymph, a clear body fluid, into a chamber at the base of these fins. The pressure raises them, a bit like the hydraulics in a digger. They rise more when the tuna hunts and changes direction than when it cruises.
*Quiz:* What helps raise a tuna's second dorsal fin? Air from its lungs · Seawater from its mouth · **Body fluid under pressure** · Tiny bones that grow longer

**3. Ram gills.** The gills take oxygen out of the water flowing over them. / Normally, a fish can stay still and pump water over its gills with its mouth and gill covers. / In tuna, that pump is too weak. A bluefin swims day and night with its mouth slightly open, so water keeps flowing in. Tunas also have some of the largest gills for their size of any fish.
*Quiz:* Why does a bluefin tuna never stop swimming? It would sink to the seafloor and get stuck · **Swimming pushes the water it breathes over its gills** · It is always being chased · It has no eyelids

**4. Stomach.** The stomach breaks down the fish and squid the tuna swallows. / Normally, a fish's stomach is as cold as the water, and cold slows digestion. / In tuna, a meal cools the stomach at first. Then digestion makes heat, and heat-saving blood vessels keep it in. Warmth speeds up digestion, so the tuna can be ready for its next meal sooner.
*Quiz:* What happens in a bluefin's stomach after a cold meal? It freezes until the next day · It stays as cold as the water · **It warms up and digests faster** · It pumps the food to the gills

**5. Heart.** The heart pumps blood to the gills and on to the rest of the body. / Normally, a fish's heart is as warm as the water around it. / In tuna, that is still true, even though the swimming muscles are warm. On a deep dive the heart can cool by 15°C within minutes. It slows down but keeps beating, and speeds up again near the warm surface.
*Quiz:* What happens to a bluefin's heart on a cold, deep dive? It stops until the tuna comes back up · It gets hotter than the muscles · It beats faster and faster · **It cools and slows, but keeps beating**

## Sources
| Card | Source | Read? |
| :--- | :--- | :--- |
| Rete | [Exploring Our Fluid Earth, University of Hawaii](https://www.manoa.hawaii.edu/exploringourfluidearth/node/1774) | Page read |
| Rete | Marcinek et al. 2001, Marine Biology 138 (three tracked fish, about 6–9°C above the water) | Search summary only |
| 2nd dorsal | [Pavlov et al. 2017, Science 357](https://pmc.ncbi.nlm.nih.gov/articles/PMC5833934) | Search summary only |
| Ram gills | [Wegner, gill studies](https://escholarship.org/uc/item/3vc060x3) | Search summary only |
| Stomach | [Carey et al. 1984, J. Exp. Biol. 109](https://journals.biologists.com/jeb/article/109/1/1/4154/Bluefin-Tuna-Warm-Their-Viscera-During-Digestion) | Search summary only |
| Stomach | [Stevens and McLeese 1984](https://pubmed.ncbi.nlm.nih.gov/6720923/) | Search summary only |
| Heart | [University of Manchester, 2015](https://www.manchester.ac.uk/about/news/how-tuna-stay-warm-with-cold-hearts/) | Page read |

**Before shipping:** read the "search summary only" papers in full; find a source for the "Normally" lines about fin muscles, pumping gills and cold stomachs; "+10–20°C" fits large adults only.

Draft with the same texts: https://claude.ai/artifact/J6nALNoVKchn39DSZiQ1zN
