export type CourseDifficulty = 'regular' | 'hard';

export interface CourseData {
  name: string;
  difficulty: CourseDifficulty;
  total_par: number;
  hole_pars: number[];
}

// Helper to distribute total par across 18 holes
// Walkabout courses are 18 holes, typically par 2-4 per hole
function distributePar(total: number): number[] {
  const holes = Array(18).fill(3);
  let current = holes.reduce((a, b) => a + b, 0); // 54
  let diff = total - current;
  // Distribute difference by incrementing/decrementing holes
  const indices = [1, 4, 7, 10, 13, 16, 2, 5, 8, 11, 14, 17, 0, 3, 6, 9, 12, 15];
  let i = 0;
  while (diff > 0 && i < indices.length) {
    if (holes[indices[i]] < 5) { holes[indices[i]]++; diff--; }
    i++;
  }
  i = 0;
  while (diff < 0 && i < indices.length) {
    if (holes[indices[i]] > 2) { holes[indices[i]]--; diff++; }
    i++;
  }
  return holes;
}

function makeCourse(name: string, regularPar: number, hardPar: number): CourseData[] {
  return [
    { name, difficulty: 'regular', total_par: regularPar, hole_pars: distributePar(regularPar) },
    { name, difficulty: 'hard', total_par: hardPar, hole_pars: distributePar(hardPar) },
  ];
}

export const COURSES: CourseData[] = [
  ...makeCourse('8-Bit Lair', 57, 61),
  ...makeCourse('20,000 Leagues Under the Sea', 59, 60),
  ...makeCourse('Alfheim', 57, 61),
  ...makeCourse("Alice's Adventures in Wonderland", 64, 66),
  ...makeCourse('Arizona Modern', 66, 65),
  ...makeCourse('Around the World in 80 Days', 57, 56),
  ...makeCourse('Atlantis', 59, 59),
  ...makeCourse("Bogey's Bonanza", 60, 67),
  ...makeCourse('Cherry Blossom', 63, 67),
  ...makeCourse('Crystal Lair', 58, 58),
  ...makeCourse('El Dorado', 62, 61),
  ...makeCourse('Forgotten Fairyland', 64, 59),
  ...makeCourse('Gardens of Babylon', 61, 64),
  ...makeCourse('Holiday Hideaway', 56, 55),
  ...makeCourse('Ice Lair', 61, 59),
  ...makeCourse('Journey to the Center of the Earth', 56, 60),
  ...makeCourse('Labyrinth', 64, 65),
  ...makeCourse('Laser Lair', 57, 58),
  ...makeCourse('Mars Gardens', 58, 60),
  ...makeCourse('Meow Wolf', 57, 57),
  ...makeCourse('Mount Olympus', 61, 62),
  ...makeCourse('Myst', 61, 63),
  ...makeCourse('Original Gothic', 54, 64),
  ...makeCourse('Quixote Valley', 54, 60),
  ...makeCourse('Raptor Cliffs', 59, 59),
  ...makeCourse('Seagull Stacks', 62, 67),
  ...makeCourse('Shangri-La', 64, 68),
  ...makeCourse('Sweetopia', 55, 59),
  ...makeCourse('Temple at Zerzura', 63, 60),
  ...makeCourse('Tethys Station', 63, 64),
  ...makeCourse('Tiki a Coco', 55, 57),
  ...makeCourse('Tokyo', 55, 55),
  ...makeCourse('Tourist Trap', 57, 61),
  ...makeCourse('Upside Town', 58, 63),
  ...makeCourse('Venice', 58, 60),
  ...makeCourse('Viva Las Elvis', 57, 60),
  ...makeCourse('Wallace and Gromit', 55, 55),
  ...makeCourse("Widow's Walkabout", 61, 60),
];
