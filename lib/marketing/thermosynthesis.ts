/**
 * Exact Thermosynthesis event data mirrored from https://thermopilled.eu
 * (source: github.com/dncolomer/ground-state).
 */
export const THERMOSYNTHESIS = {
  name: "Thermosynthesis",
  organiser: "Uncertain Systems",
  coOrganiser: "Marvin Baumann",
  dateStatus: "26-28 February 2027",
  venue: "Gray's Inn",
  venueLine: "Gray's Inn, London",
  address: "8 South Square, London WC1R 5ET",
  nearestStation: "Nearest station: Chancery Lane",
  venueUrl: "https://www.graysinn.org.uk/",
  venueLabel: "graysinn.org.uk",
  mapsEmbedUrl:
    "https://www.google.com/maps?q=Gray%27s+Inn,+London+WC1R+5ET&output=embed",
  mapsLinkUrl:
    "https://www.google.com/maps/search/?api=1&query=Gray%27s+Inn%2C+London+WC1R+5ET",
  contactEmail: "uncertainsystems@gmail.com",
  siteUrl: "https://thermopilled.eu",
  registrationOpens: "1 November",
  keynoteSpeaker: "Maxwell Ramstead",
  keynoteSchedule: "Saturday 27 February, The Hall",
  keynoteSummary:
    "Maxwell Ramstead opens Day 2 with a keynote on the foundations and future of thermodynamic computing and Active Inference.",
  fundingGoalGbp: 15000,
  fundedGbp: 4000,
  heroLead:
    "A global gathering for researchers and builders in Thermo AI: thermodynamic computing, energy-based models, and Active Inference.",
  aboutLeft: [
    "Today's AI is data-hungry, compute-intensive, and energy-inefficient. Despite massive resources, it often produces brittle results for real-world problems.",
    "A convergence is happening across related fields: thermodynamic computing hardware, energy-based models, and Active Inference. The promise is machine intelligence as efficient, representation-rich, and adaptive as the biological gold standard: the human mind.",
  ],
  aboutRight: [
    "Thermosynthesis brings together the global community building this future. For three days in London, students, scientists, and entrepreneurs will share research, build together, and shape where the field goes next.",
    "This is a non-profit event. The organisers self-funded £4,000 and sponsorship covers the rest. Attendance is free.",
  ],
  programmeDays: [
    {
      day: "Day 1",
      date: "Friday 26 Feb",
      title: "Learning",
      description:
        "Thermodynamic Computing School. Lectures, worked problems, mentorship in small groups. Limited to 60 participants.",
    },
    {
      day: "Day 2",
      date: "Saturday 27 Feb",
      title: "Presentations + Coding Jam",
      description:
        "Keynote opens the day. Teams compete on set challenges with prizes. Science panels run in scheduled blocks.",
    },
    {
      day: "Day 3",
      date: "Sunday 28 Feb",
      title: "Socializing + Discussion",
      description:
        "Lightning talks, poster sessions, and moderated discussions. A day to connect and explore ideas together.",
    },
  ],
  venueDescription:
    "The Honourable Society of Gray's Inn is one of the four Inns of Court, with six centuries of history. The Elizabethan Hall holds the Great Screen from the 1570s and stained glass from the 1400s. The Walks run five acres of lawn through the city.",
  registerLead:
    "Attendance is free. Accommodation and food are at your own expense (meals during the coding jam are included).",
  registerNote:
    "Attendance is free. Accommodation and food at your own expense. Meals during the coding jam included.",
  dayOptions: [
    { value: "fri-26", label: "Fri 26 Feb: Learning" },
    { value: "sat-27", label: "Sat 27 Feb: Presentations + Coding Jam" },
    { value: "sun-28", label: "Sun 28 Feb: Socializing + Discussion" },
  ],
  images: {
    hero: "/community-events/thermosynthesis/hero-thermal.webp",
    keynote: "/community-events/thermosynthesis/maxwell-ramstead.webp",
    hall: "/community-events/thermosynthesis/grays-inn-hall.jpg",
    square: "/community-events/thermosynthesis/grays-inn-square.jpg",
    walks: "/community-events/thermosynthesis/grays-inn-walks.jpg",
  },
} as const;
