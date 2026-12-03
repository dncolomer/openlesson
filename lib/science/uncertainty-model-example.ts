/**
 * Inspect-panel copy for the public uncertainty-model figure.
 * The board walk is the Bayes disease-test problem drawn on
 * public/science/uncertainty-model.webp. There is no separate tutorial dump in-repo;
 * these strings follow that figure's explored, set-aside, and unexplored routes.
 */

export const UNCERTAINTY_MODEL_EXAMPLE = {
  eyebrow: "BOARD PROBLEM",
  title: "Bayes disease test",
  openLabel: "Inspect the problem on the board",
  closeLabel: "Close",
  problemEyebrow: "THE PROBLEM",
  problemTitle: "P(sick | +)",
  problem:
    "1% of people have the disease. The test finds it 90% of the time when someone is sick, and gives a false positive 5% of the time when someone is healthy. If a person tests positive, what is P(sick | +)?",
  problemNote:
    "This is the problem Uncertain Systems uses as an example uncertainty model: a hidden-state walk, not a formula first.",
  exploredEyebrow: "EXPLORED",
  exploredLead: "Seven steps on the cheapest walk: count with people, then put the positives together.",
  explored: [
    {
      n: "01",
      title: "Read the question",
      kicker: "Which way round?",
      body: "The question is P(sick | +): given a positive test, how likely is the person sick? Not the other way round.",
    },
    {
      n: "02",
      title: "List the givens",
      kicker: "What we know",
      body: "1% have the disease. The test finds 90% of those who are sick. 5% of healthy people still test positive.",
    },
    {
      n: "03",
      title: "Imagine 1,000 people",
      kicker: "Count with people",
      body: "A thousand people is a round crowd you can hold in mind. Every later count is a share of that thousand.",
    },
    {
      n: "04",
      title: "10 sick, drawn as people",
      kicker: "Count with people",
      body: "1% of 1,000 is 10 people who are sick. Draw them as people, not as a percentage, so the next counts stay concrete.",
    },
    {
      n: "05",
      title: "9 of them test positive",
      kicker: "True positives",
      body: "The test finds 90% of the sick, so 9 of those 10 people test positive.",
    },
    {
      n: "06",
      title: "990 healthy, 49.5 false positives",
      kicker: "False positives",
      body: "The other 990 people are healthy. 5% of them still test positive: 49.5 false positives.",
    },
    {
      n: "07",
      title: "Put it together",
      kicker: "Sick positives + all positives",
      body: "9 true positives plus 49.5 false positives is 58.5 positive tests. Then P(sick | +) is 9 / 58.5, about 15 in 100 — far below the 90% many people expect from the detection rate alone.",
    },
  ],
  setAsideEyebrow: "SET ASIDE",
  setAsideLead: "Useful, and not the walk this board takes first.",
  setAside: [
    {
      title: "Bayes' formula",
      body: "P(sick | +) = P(+ | sick) P(sick) / P(+). The formula is the same claim as the people-count. This board sets it aside until the counts are in hand.",
    },
    {
      title: "Write out Bayes' rule",
      body: "Writing the symbols first is a valid route. Here it stays off the explored walk so the counts can carry the argument.",
    },
  ],
  unexploredEyebrow: "NOT EXPLORED",
  unexploredLead: "Open routes on the same problem that this walk does not take.",
  unexplored: [
    {
      title: "Probability tree",
      body: "Branch sick / healthy, then + / − on each branch. Same numbers, drawn as a tree instead of a crowd of 1,000.",
    },
    {
      title: "Sanity check",
      body: "Why so low? The 1% base rate. Most people who test positive were never in the sick group, so a 90% detection rate cannot mean a 90% answer.",
    },
  ],
} as const;

export function uncertaintyModelExampleText(
  copy: typeof UNCERTAINTY_MODEL_EXAMPLE = UNCERTAINTY_MODEL_EXAMPLE,
): string {
  return [
    copy.title,
    copy.problem,
    copy.problemNote,
    copy.exploredLead,
    ...copy.explored.flatMap((step) => [step.title, step.kicker, step.body]),
    copy.setAsideLead,
    ...copy.setAside.flatMap((item) => [item.title, item.body]),
    copy.unexploredLead,
    ...copy.unexplored.flatMap((item) => [item.title, item.body]),
  ].join("\n");
}
