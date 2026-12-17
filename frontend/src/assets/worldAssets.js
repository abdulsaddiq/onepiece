/**
 * Centralized Asset Registry for GRAND LINE — The Living One Piece World.
 *
 * Categories:
 * - backgrounds: Beach, ocean, sky, and deck layers
 * - characters: Companion artwork slots (original SVG companion by default;
 *   user-supplied official character sprites can be wired here)
 * - devilFruits: Canon Devil Fruit illustrations (Stage 3)
 * - hakiEffects: Haki aura & visual overlays (Stage 4)
 * - wantedPosters: Profile poster frames & stamps (Stage 5)
 * - pirateFlags: Jolly Roger & crew flags
 * - ships: Distant & docked pirate vessels
 * - environmentObjects: Barrels, ropes, compasses, chests, Den Den Mushi
 * - uiTextures: Weathered wood, parchment, canvas, brass
 * - soundEffects: Optional ambient audio (Stage 5, off by default)
 */

export const WORLD_ASSETS = {
  backgrounds: {
    sky: "procedural://tropical-sky",
    ocean: "procedural://grand-line-ocean",
    beach: "procedural://sandy-shore",
  },
  ships: {
    distantGalleon: "procedural://pirate-galleon",
  },
  pirateFlags: {
    strawHatBanner: "procedural://pirate-flag",
  },
  environmentObjects: {
    palmTree: "procedural://tropical-palm",
    woodenDeck: "procedural://weathered-deck",
    compass: "procedural://brass-compass",
    barrel: "procedural://oak-barrel",
    denDenMushi: "procedural://den-den-mushi",
  },
  characters: {
    defaultCompanion: "luffy",
    companions: {
      luffy: {
        name: "Monkey D. Luffy",
        role: "Straw Hat Captain",
        sleepPrompt: "Wake Luffy to open the Den Den Mushi",
        awakeLabel: "Shishishi! Ready to set sail!",
        holdingLabel: "Gomu Gomu no... Den Den Mushi!",
        suppliedSleepingSrc: null,
        suppliedAwakeSrc: null,
        suppliedHoldingSrc: null,
        suppliedSurprisedSrc: null,
      },
      zoro: {
        name: "Roronoa Zoro",
        role: "First Mate",
        sleepPrompt: "Wake Zoro to open the Den Den Mushi",
        awakeLabel: "Hm? Need a navigator or a swordsman?",
        suppliedSleepingSrc: null,
        suppliedAwakeSrc: null,
      },
    },
  },
  devilFruits: {
    classifications: {
      Paramecia: { accent: "#8b5cf6", frame: "#5b21b6", badge: "Paramecia" },
      Zoan: { accent: "#d97706", frame: "#92400e", badge: "Zoan" },
      Logia: { accent: "#0284c7", frame: "#075985", badge: "Logia" },
    },
    defaultArt: "procedural://fruit/default",
  },
  hakiEffects: {},
  soundEffects: {},
};
