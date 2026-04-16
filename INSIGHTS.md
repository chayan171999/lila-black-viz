# Insights

Three things I learned about LILA BLACK using the visualization tool.

---

## Insight 1: Loot is collapsing into a few hotspots — most of the map is economically dead

**What caught my eye:**
On all three maps, a small fraction of the map area accounts for a disproportionate share of all loot pickups. On Ambrose Valley, just 3 grid cells (out of a 8×8 area) account for **30% of all 9,955 loot events**. Grand Rift is even more concentrated: 3 cells hold **33.4%** of its 880 loot events.

**The concrete pattern:**
In Ambrose Valley, the dominant loot cell (center-map, upper half) recorded 1,414 pickups — nearly double the second-place cell (838). On Lockdown, the top loot cluster sits in the upper-center quadrant and accounts for 27.6% of all loot.

Visualize this with the **Loot Density heatmap** on any map — the contrast between the bright center cluster and the dark periphery is stark.

**What's actionable:**
- The loot distribution is likely driving player routing. Players are pathing toward known loot hotspots before extracting, which compresses early-game movement into predictable corridors.
- **Metric to watch:** Loot pickup spread (Gini coefficient or % of map area holding 80% of pickups). If this number is rising patch over patch, the map is getting more "solved."
- **Action items for level designers:**
  1. Audit what's in the high-loot cells — is there a chest spawn or named POI driving this? If it's unintentional, redistribute spawn weights.
  2. Add loot incentives (higher-tier loot, unique items) in the underused peripheral zones to pull players off the main corridor.
  3. Consider whether loot concentration near center is intentional for funnel design — if so, document it, because it's clearly working.

**Why a level designer should care:**
Predictable loot routing means predictable combat. If everyone knows where the good loot is, ambush meta dominates and the map loses replayability. This data tells you exactly which POIs are over-tuned.

---

## Insight 2: Lockdown is significantly more lethal than other maps — but for bots, not humans

**What caught my eye:**
The kill-to-death ratio of humans against bots (BotKill / BotKilled) varies meaningfully by map:
- Ambrose Valley: **3.70 K/D**
- Grand Rift: **4.17 K/D**
- Lockdown: **2.54 K/D**

Lockdown's K/D is 32% lower than Grand Rift's. Humans are dying to bots at nearly twice the relative rate on Lockdown compared to other maps.

**The concrete pattern:**
Lockdown has 426 BotKill events and 168 BotKilled events across 171 matches. That's 168 times a human died to a bot — a 39.5% bot-death rate relative to bot-kills. On Ambrose Valley, the same ratio is 27.1%. Lockdown also has 17 storm deaths (matching Ambrose Valley's total despite having far fewer total matches), suggesting players are also getting caught by the storm more often — a sign that the map's geometry is creating dangerous dead-ends.

Visualize this: switch to **Death Zones heatmap** on Lockdown and compare it to Ambrose Valley — the death cluster density relative to map area is visibly tighter.

**What's actionable:**
- Lockdown's close-quarters design is likely the cause: bots in tight corridors are harder to evade, and the storm may be cutting off escape routes faster.
- **Metric to watch:** Human K/D against bots per map, tracked per patch. A drop here is an early signal that bot AI tuning or map geometry is creating unfair encounters.
- **Action items for level designers:**
  1. Review bot spawn placement on Lockdown — are bots spawning in positions that block natural extraction routes?
  2. Cross-reference the death heatmap with the storm death locations (visible in the Storm Deaths layer). If they overlap, the storm is funneling players into bot-heavy zones.
  3. Consider adding more vertical cover or secondary paths in the high-death zones to give players counterplay options.

**Why a level designer should care:**
If Lockdown consistently produces worse K/D than other maps, it creates a difficulty spike that frustrates players and may suppress the map's pick rate. A level designer can tune cover placement and spawn density to bring it in line with the other maps without changing the core close-quarters identity.

---

## Insight 3: Half of Ambrose Valley is never visited — and the traffic that exists is heavily funneled

**What caught my eye:**
When I overlaid the Traffic heatmap on Ambrose Valley, roughly half the map was completely dark — no movement at all. Dividing the map into a 16×16 grid, only **130 of 256 cells (51%)** were visited at all across 5 days of matches. On Lockdown it's even worse: **99/256 cells (39%)**.

More striking: the **top 20% of visited cells account for 58% of all movement** on Ambrose Valley, and 52% on Lockdown. Traffic is not just uneven — it's concentrated in a spine that runs through the center of each map.

**The concrete pattern:**
The Traffic heatmap shows a clear central corridor on Ambrose Valley. Players consistently enter, move through the middle, pick up loot (which is also concentrated there — see Insight 1), engage with bots, and extract along the same axis. The map edges are near-empty. This is likely the path of least resistance toward the extraction zone combined with loot clustering.

**What's actionable:**
- The map is functionally much smaller than it physically is. Players have self-organized an optimal route, and the level design isn't pulling them off it.
- **Metric to watch:** % of map area with at least N position events per 100 matches. This is a "map utilization" score — low scores mean wasted design effort.
- **Action items for level designers:**
  1. Identify what's in the unvisited quadrants — is there terrain blocking access, no loot incentive, or is the storm wall making those areas risky? The fix depends on root cause.
  2. Place a high-value objective (rare loot cache, extraction bonus) in one of the dark quadrants to pull a subset of players off the main route and create more varied engagements.
  3. Consider whether the central corridor is intentional (a "main street" design philosophy) — if so, the edge zones may need to be repurposed or shrunk in a future map revision to avoid wasted geometry.

**Why a level designer should care:**
Half a map nobody visits is wasted art, design, and performance budget. More importantly, when all players funnel the same route, matches become predictable and replayability suffers. This data gives you the exact quadrants to fix.
