const m = (n) => `/catalog-photos/High_quality/Manali/${n}.avif`
const s = (n) => `/catalog-photos/High_quality/shimla/${n}.avif`
const k = (n) => `/catalog-photos/High_quality/kashmir/${n}.avif`
const kl = (n) => `/catalog-photos/High_quality/Kerala/${n}.avif`

export const DESTINATION_PHOTO_UPGRADES = {
  manali: {
    image: m(1),
    gallery: [m(1), m(2), m(3), m(4), m(5), m(6), m(7), m(8)],
  },
  kasol: {
    image: m(9),
    gallery: [m(9), m(10), m(11), m(12), m(13), m(4)],
  },
  shimla: {
    image: s(1),
    gallery: [s(1), s(2), s(3), s(4), s(5), s(6), s(7), s(8)],
  },
  kashmir: {
    image: k(1),
    gallery: [k(1), k(2), k(3), k(4), k(5), k(6), k(7), k(8)],
  },
  kerala: {
    image: kl(1),
    gallery: [kl(1), kl(2), kl(3), kl(4), kl(5), kl(6), kl(7), kl(8)],
  },
}

export const PACKAGE_PHOTO_UPGRADES = {
  // Manali (6 packages)
  'manali-couple-kullu-manali-3d2n': {
    image: m(1),
    gallery: [m(1), m(2), m(3), m(4), m(5)],
  },
  'manali-family-kullu-manali-3d2n': {
    image: m(2),
    gallery: [m(2), m(3), m(6), m(7), m(8)],
  },
  'manali-bachelors-kullu-manali-3d2n': {
    image: m(3),
    gallery: [m(3), m(4), m(9), m(10), m(11)],
  },
  'manali-couple-kasol-manali-4d3n': {
    image: m(4),
    gallery: [m(4), m(5), m(12), m(13), m(1)],
  },
  'manali-family-kasol-manali-4d3n': {
    image: m(5),
    gallery: [m(5), m(6), m(7), m(10), m(12)],
  },
  'manali-bachelors-kasol-manali-4d3n': {
    image: m(6),
    gallery: [m(6), m(8), m(11), m(13), m(2)],
  },

  // Kasol (3 packages)
  'kasol-couple-kasol-manali-kasol-stay-4d3n': {
    image: m(9),
    gallery: [m(9), m(10), m(11), m(12), m(13)],
  },
  'kasol-family-kasol-manali-kasol-stay-4d3n': {
    image: m(10),
    gallery: [m(10), m(12), m(7), m(8), m(13)],
  },
  'kasol-bachelors-kasol-manali-kasol-stay-4d3n': {
    image: m(11),
    gallery: [m(11), m(13), m(9), m(3), m(7)],
  },

  // Shimla (9 packages)
  'shimla-couple-shimla-manali-4d3n': {
    image: s(1),
    gallery: [s(1), s(2), s(3), s(4), s(5)],
  },
  'shimla-family-shimla-manali-4d3n': {
    image: s(2),
    gallery: [s(2), s(6), s(7), s(8), s(9)],
  },
  'shimla-bachelors-shimla-manali-4d3n': {
    image: s(3),
    gallery: [s(3), s(10), s(11), s(12), s(13)],
  },
  'shimla-couple-shimla-manali-5d4n': {
    image: s(4),
    gallery: [s(4), s(14), s(15), s(16), s(17)],
  },
  'shimla-family-shimla-manali-5d4n': {
    image: s(5),
    gallery: [s(5), s(19), s(1), s(6), s(11)],
  },
  'shimla-bachelors-shimla-manali-5d4n': {
    image: s(6),
    gallery: [s(6), s(7), s(12), s(15), s(19)],
  },
  'shimla-couple-shimla-manali-kasol-kasol-stay-5d4n': {
    image: s(7),
    gallery: [s(7), s(8), m(9), s(13), s(16)],
  },
  'shimla-family-shimla-manali-kasol-kasol-stay-5d4n': {
    image: s(8),
    gallery: [s(8), s(9), m(10), s(14), s(17)],
  },
  'shimla-bachelors-shimla-manali-kasol-kasol-stay-5d4n': {
    image: s(9),
    gallery: [s(9), s(10), m(11), s(15), s(19)],
  },

  // Kashmir (6 packages)
  'kashmir-couple-4d3n': {
    image: k(1),
    gallery: [k(1), k(2), k(3), k(4), k(5)],
  },
  'kashmir-family-4d3n': {
    image: k(6),
    gallery: [k(6), k(7), k(8), k(9), k(10)],
  },
  'kashmir-couple-5d4n': {
    image: k(11),
    gallery: [k(11), k(12), k(14), k(15), k(2)],
  },
  'kashmir-family-5d4n': {
    image: k(16),
    gallery: [k(16), k(17), k(18), k(19), k(3)],
  },
  'kashmir-couple-6d5n': {
    image: k(3),
    gallery: [k(3), k(14), k(18), k(5), k(12)],
  },
  'kashmir-family-6d5n': {
    image: k(8),
    gallery: [k(8), k(15), k(19), k(7), k(11)],
  },

  // Kerala (15 packages)
  'kerala-couple-4d3n': {
    image: kl(1),
    gallery: [kl(1), kl(2), kl(3), kl(4), kl(5)],
  },
  'kerala-family-4d3n': {
    image: kl(2),
    gallery: [kl(2), kl(6), kl(7), kl(8), kl(9)],
  },
  'kerala-bachelors-4d3n': {
    image: kl(3),
    gallery: [kl(3), kl(10), kl(11), kl(12), kl(14)],
  },
  'kerala-couple-5d4n': {
    image: kl(4),
    gallery: [kl(4), kl(15), kl(16), kl(17), kl(18)],
  },
  'kerala-family-5d4n': {
    image: kl(5),
    gallery: [kl(5), kl(19), kl(20), kl(1), kl(6)],
  },
  'kerala-bachelors-5d4n': {
    image: kl(6),
    gallery: [kl(6), kl(7), kl(11), kl(15), kl(19)],
  },
  'kerala-couple-trivandrum-5d4n': {
    image: kl(7),
    gallery: [kl(7), kl(8), kl(12), kl(16), kl(20)],
  },
  'kerala-family-trivandrum-5d4n': {
    image: kl(8),
    gallery: [kl(8), kl(9), kl(14), kl(17), kl(1)],
  },
  'kerala-bachelors-trivandrum-5d4n': {
    image: kl(9),
    gallery: [kl(9), kl(10), kl(15), kl(18), kl(2)],
  },
  'kerala-couple-varkala-6d5n': {
    image: kl(10),
    gallery: [kl(10), kl(11), kl(16), kl(19), kl(3)],
  },
  'kerala-family-varkala-6d5n': {
    image: kl(11),
    gallery: [kl(11), kl(12), kl(17), kl(20), kl(4)],
  },
  'kerala-bachelors-varkala-6d5n': {
    image: kl(12),
    gallery: [kl(12), kl(14), kl(18), kl(1), kl(5)],
  },
  'kerala-couple-jatayu-6d5n': {
    image: kl(14),
    gallery: [kl(14), kl(15), kl(19), kl(2), kl(6)],
  },
  'kerala-family-jatayu-6d5n': {
    image: kl(15),
    gallery: [kl(15), kl(16), kl(20), kl(3), kl(7)],
  },
  'kerala-bachelors-jatayu-6d5n': {
    image: kl(16),
    gallery: [kl(16), kl(17), kl(18), kl(4), kl(8)],
  },
}
