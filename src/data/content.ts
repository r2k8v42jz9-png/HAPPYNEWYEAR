/**
 * ─────────────────────────────────────────────────────────────
 *  EVERYTHING YOU MIGHT WANT TO CHANGE IS IN THIS ONE FILE.
 * ─────────────────────────────────────────────────────────────
 *  • Keep the quotation marks around every text.
 *  • \n starts a new line.
 *  • ♡ is drawn as a small hand-inked heart wherever you type it.
 *  • English and Cyrillic letters both work.
 */

export type Memory = {
  /** Path inside the /public folder, starting with a slash. */
  src: string;
  /** Handwritten under the photo. Use "" for none. */
  caption: string;
  /** Small date line. Use "" for none. */
  date?: string;
  /** Describes the photo for screen readers. Falls back to the caption. */
  alt?: string;
  /** Which part stays visible when the photo is cropped, e.g. "50% 20%" for faces near the top. */
  focus?: string;
};

export const content = {
  /** Browser tab title and link-preview text. Keep it discreet: anyone with the link can see it. */
  site: {
    title: "A Little Place for You ♡",
    description: "Something small, made with care.",
    /** Shown only when a phone is held sideways. */
    turnPhone: "This little place is best held upright.",
  },

  /* 1 ─ Opening */
  opening: {
    date: "December 2026",
    line: "Some moments deserve\nto last forever.",
    invitation: "Before this year ends,\nthere’s something I want you to know...",
    button: "Enter my little world ♡",
  },

  /* 2 ─ Envelope */
  envelope: {
    title: "A letter for you.",
    subtitle: "Open it whenever you’re ready.",
  },

  /* 3 ─ Letter: add or remove paragraphs freely, the paper grows with the text */
  letter: {
    greeting: "My favourite person,",
    paragraphs: [
      "As this year comes to an end, I wanted to create something special for you.",
      "I know that sometimes words aren’t enough to express how much someone means to us.",
      "So I made this little place.",
      "A place filled with little pieces of my heart, memories, and things I wanted you to know.",
      "No matter how many days pass or how many miles separate us, you will always be someone incredibly special to me.",
      "And I’m so happy that I get to welcome another year with you in my life.",
    ],
    closing: "With love,",
    signature: "Always yours. ♡",
    next: "Keep it close",
  },

  /* 4 ─ Rose */
  rose: {
    first: "Some things become more beautiful with time.",
    second: "And some people make every year more meaningful.",
    next: "Remember with me",
  },

  /* 5 ─ Photographs: shown in exactly this order. Copy a { } block to add one. */
  memories: {
    title: "Little moments, endless memories.",
    /** false hides any slot whose photo file is missing (recommended before you send the link). */
    showEmptySlots: true,
    photos: [
      { src: "/images/memories/photo-01.jpg", caption: "", date: "", focus: "50% 22%" },
      { src: "/images/memories/photo-02.jpg", caption: "", date: "", focus: "50% 15%" },
      { src: "/images/memories/photo-03.jpg", caption: "", date: "", focus: "50% 20%" },
      { src: "/images/memories/photo-04.jpg", caption: "", date: "", focus: "31% 50%" },
    ] as Memory[],
    next: "There’s something else",
  },

  /* 6 ─ The snow globe */
  globe: {
    title: "Our little universe.",
    hint: "Each star is keeping something for you.\nTap the glass to come closer.",
    /** Exactly eight: one for each star. */
    stars: [
      "You are my favourite person.",
      "I would choose you in every lifetime.",
      "You make ordinary moments extraordinary.",
      "My favourite place is beside you.",
      "I hope we create a thousand more memories together.",
      "No distance could change what you mean to me.",
      "Here’s to growing together in 2027.",
      "I never want this dance to end.",
    ],
    wish: "One last wish ♡",
    promise: "No matter how big the world is,\nI always want to dance with you.",
    greeting: "Happy New Year, my love. ♡",
    next: "It’s almost midnight",
  },

  /* 7 ─ New Year */
  newYear: {
    oldYear: "2026",
    newYear: "2027",
    ends: "One chapter ends...",
    begins: "Another begins.",
    welcome: "Welcome,",
    promise: "One more year.\nAnother thousand memories to make.",
    wish: "I hope this year brings us closer,\ngives us more moments together,\nand fills our lives with reasons to smile.",
    greeting: "Happy New Year,\nmy love. ♡",
    next: "One last thing",
  },

  /* 8 ─ Final screen */
  final: {
    first: "And if I had to choose\nall over again,",
    second: "I’d still choose you.",
    thanks: "Thank you for being my favourite part of this world.",
    madeWith: "Made with love, just for you. ♡",
    /** Your discreet signature: a name, an initial, or a private nickname. */
    signature: "always yours",
  },
};
