const P = {
  hadimba: '/catalog-photos/places/hadimba-temple-manali.jpg',
  solang: '/catalog-photos/places/solang-valley-snow.jpg',
  sissu: '/catalog-photos/places/atal-tunnel-sissu.jpg',
  manaliCap: '/catalog-photos/destinations/manali-capsule.jpg',
  kasolRiver: '/catalog-photos/places/parvati-river-kasol.jpg',
  manikaran: '/catalog-photos/places/manikaran-hot-springs.jpg',
  kasolCap: '/catalog-photos/destinations/kasol-capsule.jpg',
  shimlaRidge: '/catalog-photos/places/shimla-ridge-church.jpg',
  kufri: '/catalog-photos/places/kufri-himalayas.jpg',
  shimlaCap: '/catalog-photos/destinations/shimla-capsule.jpg',
  dalLake: '/catalog-photos/dal-lake.jpg',
  gulmarg: '/catalog-photos/places/gulmarg-snow.jpg',
  pahalgam: '/catalog-photos/places/pahalgam-lidder.jpg',
  sonamarg: '/catalog-photos/places/sonamarg-meadow.jpg',
  houseboat: '/catalog-photos/kerala-houseboat.jpg',
  munnar: '/catalog-photos/places/munnar-tea-hills.jpg',
  varkala: '/catalog-photos/places/varkala-cliff-beach.jpg',
  jatayu: '/catalog-photos/places/jatayu-earth-center.jpg',
  kovalam: '/catalog-photos/places/kovalam-beach-trivandrum.jpg',
  athirappilly: '/catalog-photos/places/athirappilly-falls.jpg',
}

export const PACKAGE_PHOTO_UPGRADES = {
  // Manali
  'manali-couple-kullu-manali-3d2n': {
    image: P.hadimba,
    gallery: [P.hadimba, P.solang, P.sissu, P.manaliCap],
  },
  'manali-family-kullu-manali-3d2n': {
    image: P.solang,
    gallery: [P.solang, P.hadimba, P.sissu, P.manaliCap],
  },
  'manali-bachelors-kullu-manali-3d2n': {
    image: P.sissu,
    gallery: [P.sissu, P.solang, P.hadimba, P.manaliCap],
  },
  'manali-couple-kasol-manali-4d3n': {
    image: P.solang,
    gallery: [P.solang, P.kasolRiver, P.hadimba, P.sissu],
  },
  'manali-family-kasol-manali-4d3n': {
    image: P.sissu,
    gallery: [P.sissu, P.hadimba, P.kasolRiver, P.manikaran],
  },
  'manali-bachelors-kasol-manali-4d3n': {
    image: P.kasolRiver,
    gallery: [P.kasolRiver, P.solang, P.sissu, P.manikaran],
  },

  // Kasol
  'kasol-couple-kasol-manali-kasol-stay-4d3n': {
    image: P.kasolRiver,
    gallery: [P.kasolRiver, P.manikaran, P.kasolCap, P.solang],
  },
  'kasol-family-kasol-manali-kasol-stay-4d3n': {
    image: P.manikaran,
    gallery: [P.manikaran, P.kasolRiver, P.sissu, P.kasolCap],
  },
  'kasol-bachelors-kasol-manali-kasol-stay-4d3n': {
    image: P.kasolCap,
    gallery: [P.kasolCap, P.kasolRiver, P.manikaran, P.solang],
  },

  // Shimla
  'shimla-couple-shimla-manali-4d3n': {
    image: P.shimlaRidge,
    gallery: [P.shimlaRidge, P.kufri, P.hadimba, P.shimlaCap],
  },
  'shimla-family-shimla-manali-4d3n': {
    image: P.kufri,
    gallery: [P.kufri, P.shimlaRidge, P.solang, P.shimlaCap],
  },
  'shimla-bachelors-shimla-manali-4d3n': {
    image: P.shimlaCap,
    gallery: [P.shimlaCap, P.kufri, P.shimlaRidge, P.sissu],
  },
  'shimla-couple-shimla-manali-5d4n': {
    image: P.kufri,
    gallery: [P.kufri, P.solang, P.shimlaRidge, P.sissu],
  },
  'shimla-family-shimla-manali-5d4n': {
    image: P.shimlaRidge,
    gallery: [P.shimlaRidge, P.hadimba, P.kufri, P.solang],
  },
  'shimla-bachelors-shimla-manali-5d4n': {
    image: P.sissu,
    gallery: [P.sissu, P.kufri, P.shimlaRidge, P.solang],
  },
  'shimla-couple-shimla-manali-kasol-kasol-stay-5d4n': {
    image: P.hadimba,
    gallery: [P.hadimba, P.kasolRiver, P.shimlaRidge, P.kufri],
  },
  'shimla-family-shimla-manali-kasol-kasol-stay-5d4n': {
    image: P.manikaran,
    gallery: [P.manikaran, P.shimlaRidge, P.solang, P.kufri],
  },
  'shimla-bachelors-shimla-manali-kasol-kasol-stay-5d4n': {
    image: P.kasolRiver,
    gallery: [P.kasolRiver, P.kufri, P.sissu, P.shimlaRidge],
  },

  // Kashmir
  'kashmir-couple-4d3n': {
    image: P.dalLake,
    gallery: [P.dalLake, P.gulmarg, P.pahalgam, P.sonamarg],
  },
  'kashmir-family-4d3n': {
    image: P.pahalgam,
    gallery: [P.pahalgam, P.dalLake, P.gulmarg, P.sonamarg],
  },
  'kashmir-couple-5d4n': {
    image: P.gulmarg,
    gallery: [P.gulmarg, P.dalLake, P.pahalgam, P.sonamarg],
  },
  'kashmir-family-5d4n': {
    image: P.sonamarg,
    gallery: [P.sonamarg, P.pahalgam, P.gulmarg, P.dalLake],
  },
  'kashmir-couple-6d5n': {
    image: P.sonamarg,
    gallery: [P.sonamarg, P.gulmarg, P.dalLake, P.pahalgam],
  },
  'kashmir-family-6d5n': {
    image: P.gulmarg,
    gallery: [P.gulmarg, P.sonamarg, P.pahalgam, P.dalLake],
  },

  // Kerala
  'kerala-couple-4d3n': {
    image: P.munnar,
    gallery: [P.munnar, P.houseboat, P.athirappilly, P.kovalam],
  },
  'kerala-family-4d3n': {
    image: P.houseboat,
    gallery: [P.houseboat, P.munnar, P.athirappilly, P.kovalam],
  },
  'kerala-bachelors-4d3n': {
    image: P.athirappilly,
    gallery: [P.athirappilly, P.munnar, P.houseboat, P.varkala],
  },
  'kerala-couple-5d4n': {
    image: P.houseboat,
    gallery: [P.houseboat, P.munnar, P.athirappilly, P.varkala],
  },
  'kerala-family-5d4n': {
    image: P.munnar,
    gallery: [P.munnar, P.athirappilly, P.houseboat, P.kovalam],
  },
  'kerala-bachelors-5d4n': {
    image: P.athirappilly,
    gallery: [P.athirappilly, P.houseboat, P.munnar, P.varkala],
  },
  'kerala-couple-trivandrum-5d4n': {
    image: P.kovalam,
    gallery: [P.kovalam, P.munnar, P.houseboat, P.varkala],
  },
  'kerala-family-trivandrum-5d4n': {
    image: P.kovalam,
    gallery: [P.kovalam, P.houseboat, P.munnar, P.athirappilly],
  },
  'kerala-bachelors-trivandrum-5d4n': {
    image: P.varkala,
    gallery: [P.varkala, P.kovalam, P.munnar, P.houseboat],
  },
  'kerala-couple-varkala-6d5n': {
    image: P.varkala,
    gallery: [P.varkala, P.houseboat, P.munnar, P.kovalam],
  },
  'kerala-family-varkala-6d5n': {
    image: P.varkala,
    gallery: [P.varkala, P.munnar, P.houseboat, P.athirappilly],
  },
  'kerala-bachelors-varkala-6d5n': {
    image: P.varkala,
    gallery: [P.varkala, P.athirappilly, P.munnar, P.houseboat],
  },
  'kerala-couple-jatayu-6d5n': {
    image: P.jatayu,
    gallery: [P.jatayu, P.varkala, P.houseboat, P.munnar],
  },
  'kerala-family-jatayu-6d5n': {
    image: P.jatayu,
    gallery: [P.jatayu, P.munnar, P.houseboat, P.kovalam],
  },
  'kerala-bachelors-jatayu-6d5n': {
    image: P.jatayu,
    gallery: [P.jatayu, P.varkala, P.athirappilly, P.munnar],
  },
}
