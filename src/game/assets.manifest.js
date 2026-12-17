// ScorchQuest — sprite manifest.
// Art direction (one sentence): stylised 3D-rendered cartoon desert survivors and
// creatures seen from a three-quarter top-down angle under harsh sun-scorched
// orange light, bold shapes, warm rim light, cracked-sand palette.
const STYLE = 'stylized 3D cartoon render, three-quarter top-down angle, harsh orange desert sunlight, bold clean shapes, warm rim light'

const HERO = {
  hero1: `young desert explorer wearing a beige survival outfit with an orange scarf, round goggles and a small canvas backpack, ${STYLE}`,
  hero2: `clever female engineer wearing turquoise clothes, dark protective sunglasses and a futuristic cooling backpack with glowing blue vents, short black hair, ${STYLE}`,
  hero3: `wilderness explorer wearing green desert clothing, a wide-brimmed leather hat and a round water container slung across the chest, sun-tanned skin, ${STYLE}`,
  hero4: `stocky mechanic wearing brown protective coveralls, heavy work gloves and a solar-panel equipment backpack, beard and welding goggles on the forehead, ${STYLE}`,
  hero5: `elite desert warrior Layth The Blade, golden amber armor over beige clothes, curved scimitar on back, short black hair, orange scarf, ${STYLE}`,
  hero6: `legendary mystic Zaynab Mirage Caller, long dark purple hair, indigo violet robes with gold filigree, soft purple energy aura, ${STYLE}`,
}

export default {
  hero1_idle: { description: HERO.hero1, frames: 4, fps: 5, size: 72, loop: true },
  hero1_run: { description: HERO.hero1, frames: 4, fps: 10, size: 72, loop: true },
  hero2_idle: { description: HERO.hero2, frames: 4, fps: 5, size: 72, loop: true },
  hero2_run: { description: HERO.hero2, frames: 4, fps: 10, size: 72, loop: true },
  hero3_idle: { description: HERO.hero3, frames: 4, fps: 5, size: 72, loop: true },
  hero3_run: { description: HERO.hero3, frames: 4, fps: 10, size: 72, loop: true },
  hero4_idle: { description: HERO.hero4, frames: 4, fps: 5, size: 72, loop: true },
  hero4_run: { description: HERO.hero4, frames: 4, fps: 10, size: 72, loop: true },
  hero5_idle: { description: HERO.hero5, frames: 4, fps: 5, size: 72, loop: true },
  hero5_run: { description: HERO.hero5, frames: 4, fps: 10, size: 72, loop: true },
  hero6_idle: { description: HERO.hero6, frames: 4, fps: 5, size: 72, loop: true },
  hero6_run: { description: HERO.hero6, frames: 4, fps: 10, size: 72, loop: true },
  scorpion_walk: {
    description: `an oversized sand scorpion, pale amber chitin and raised stinger, ${STYLE}`,
    frames: 4, fps: 8, size: 56, loop: true,
  },
  vulture_fly: {
    description: `a scraggly desert vulture with dusty black feathers and a bare red head, wings spread, ${STYLE}`,
    frames: 4, fps: 9, size: 60, loop: true,
  },
  dust_devil_spin: {
    description: `a whirling desert dust devil tornado made of sand and dust, pale amber funnel with debris swirling around it, ${STYLE}`,
    frames: 4, fps: 10, size: 64, loop: true,
  },
  sand_tile: {
    description: `seamless sun-baked cracked desert sand ground texture with faint ripple lines, top-down, ${STYLE}`,
    frames: 4, fps: 1, size: 96, loop: true,
  },
}
