const resonances = [
  "11:2", "11:3", "11:6", "11:8", "12:5", "19:9", "2:1", "27:4", "3:1",
  "3:2", "4:3", "5:2", "5:3", "5:4", "7:2", "7:3", "7:4", "8:3", "9:4", "9:5",
];

export const dynamicalOptions = {
  dynamicalClass: [
    "Centaur", "Hyperbolic Comet", "Kuiper Belt Object", "Main Belt",
    "Mars-Crosser", "Near-Earth Asteroid", "Trojan",
  ],
  dynamicalSubclass: [
    "Centaur",
    "Hyperbolic Comet",
    "KBO>Classical>Inner",
    "KBO>Classical>Main",
    "KBO>Classical>Outer",
    "KBO>Detached",
    ...resonances.map((resonance) => `KBO>Resonant>${resonance}`),
    "KBO>SDO",
    "Kuiper Belt Object",
    "Mars-Crosser",
    "Mars-Crosser>Deep",
    "MB>Cybele",
    "MB>Hilda",
    "MB>Inner",
    "MB>Middle",
    "MB>Outer",
    "NEA>Amor",
    "NEA>Amor>PHA",
    "NEA>Apollo",
    "NEA>Apollo>PHA",
    "NEA>Aten",
    "NEA>Aten>PHA",
    "NEA>Atira",
    "NEA>Atira>PHA",
    "Trojan",
    "Trojan>L4",
    "Trojan>L5",
  ],
};

export function readDynamicalFilter(params, key) {
  const values = new Set(params.getAll(key).flatMap((value) => value.split(",").map((item) => item.trim())));
  return dynamicalOptions[key].filter((option) => values.has(option));
}
