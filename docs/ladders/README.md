# The decision ladders

A ladder asks one decision's question again and again, and each step changes one thing, so the best
choice moves. Here is an outline of each ladder; the finished ones are data in `content/ladders/`,
in the format of `content/schema/ladder.ts`. The [course map](../course-map.md) holds the options, the
conditions and the sources. Where a ladder and the map disagree, the map is right and the ladder is
a mistake.

| File | Units |
| --- | --- |
| [units-01-05.md](units-01-05.md) | Scale and choosing, APIs, traffic and caching, storing data, services and messages |
| [units-06-09.md](units-06-09.md) | Who may do what, slow or full, running and changing it, exactly right |
| [units-10-14.md](units-10-14.md) | Apps and real time, search and places, copies, splitting, surviving and cost |
| [units-15-18.md](units-15-18.md) | Data that flows, personal data, AI features, AI agents |

## How to read a ladder

- **Setting** stays the same through the steps. Where each step is a new case, such as another kind of
  data, it says so. It is in the food-delivery company, but it is not the story: a number or a detail
  in a step belongs to that step only.
- **What changes** is the one new thing. Each step starts from the step before: whatever it doesn't
  name stays as it was. Where the best choice needs more than that one thing, such as a team to run
  it, the step says that it is there. When a step moves on to other data or another task, what was
  said about the old one no longer counts.
- **Best choice** has the option's letter in the map. **↩** marks a step back to an option that won
  earlier in the same ladder. “Still” marks a step where the new fact changes nothing.
- **What you pay** is the cost of that choice at that step.
- **Rests on** names the source behind the step, by its name in the map's entry for this decision, or
  “from 10” for the entry of another one. A link is a source the map doesn't have; all of them were
  opened on 2026-12-22. “Only for” marks a source that covers one part of the step.
  - **Essay only:** an essay can't carry a step alone. Find a paper, documentation or a postmortem
    to put beside it.
  - **Needs a source:** nobody has found one yet.
- **Split** shows where experts part on a contested decision, and what each side picks.
- **Also right** is a second answer that the finished ladder and its cards accept.

## Rules

- One thing changes at each step, and most ladders keep one situation throughout. A step moves to
  other data or another task only where the decision is really made anew for each one, and then the
  Setting says so.
- 3 to 5 steps; 6 only where the map has five options.
- Every option wins at least once, and at least one step goes back.
- No step's wording names its answer or points straight at it.
- No job title as the audience. A step may name the people in it, such as couriers.
- The map's “Watch for” lines hold in every ladder that is taught.
