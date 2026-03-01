export interface Flashcard {
  id: number;
  term: string;
  definition: string;
}

export type Category = "stem" | "humanities" | "argumentative" | "language" | "general";

export const categoryMeta: Record<Category, { label: string; modes: string[] }> = {
  stem:          { label: "STEM",          modes: ["cards", "match", "explain", "socratic"] },
  humanities:    { label: "Humanities",    modes: ["cards", "match", "explain", "socratic", "debate"] },
  argumentative: { label: "Argumentative", modes: ["cards", "match", "explain", "socratic", "debate"] },
  language:      { label: "Language",      modes: ["cards", "match", "explain", "socratic"] },
  general:       { label: "General",       modes: ["cards", "match", "explain", "socratic", "debate"] },
};

export interface FlashcardSet {
  id: string;
  name: string;
  description: string;
  cards: Flashcard[];
  source: "predefined" | "custom" | "ai";
  category?: Category;
}

export const predefinedSets: FlashcardSet[] = [
  {
    id: "bio-101",
    name: "Biology 101",
    description: "Cell biology, photosynthesis, and basic life processes",
    source: "predefined",
    category: "stem",
    cards: [
      { id: 1, term: "Photosynthesis", definition: "Process by which plants convert sunlight into chemical energy" },
      { id: 2, term: "Mitochondria", definition: "Powerhouse of the cell, produces ATP" },
      { id: 3, term: "Enzyme", definition: "Protein that catalyzes biochemical reactions" },
      { id: 4, term: "Osmosis", definition: "Movement of water across a semipermeable membrane" },
      { id: 5, term: "Cell Membrane", definition: "Selectively permeable barrier surrounding the cell" },
      { id: 6, term: "DNA", definition: "Molecule that carries genetic instructions for life" },
      { id: 7, term: "RNA", definition: "Molecule that helps decode DNA into proteins" },
      { id: 8, term: "Ribosome", definition: "Organelle that assembles proteins from amino acids" },
      { id: 9, term: "Chloroplast", definition: "Organelle in plant cells where photosynthesis occurs" },
      { id: 10, term: "ATP", definition: "Adenosine triphosphate, the main energy currency of cells" },
    ],
  },
  {
    id: "physics-basics",
    name: "Physics Basics",
    description: "Energy, motion, and fundamental particles",
    source: "predefined",
    category: "stem",
    cards: [
      { id: 1, term: "Photon", definition: "A particle of light" },
      { id: 2, term: "Kinetic Energy", definition: "Energy of motion" },
      { id: 3, term: "Entropy", definition: "Measure of disorder in a system" },
      { id: 4, term: "Isotope", definition: "Atom of same element with different number of neutrons" },
      { id: 5, term: "Catalyst", definition: "Substance that speeds up a reaction without being consumed" },
      { id: 6, term: "Polymer", definition: "Large molecule made of repeating subunits" },
      { id: 7, term: "Velocity", definition: "Speed of an object in a given direction" },
      { id: 8, term: "Acceleration", definition: "Rate of change of velocity over time" },
      { id: 9, term: "Momentum", definition: "Product of an object's mass and velocity" },
      { id: 10, term: "Wavelength", definition: "Distance between consecutive peaks of a wave" },
    ],
  },
  {
    id: "chem-fundamentals",
    name: "Chemistry Fundamentals",
    description: "Atoms, reactions, and chemical bonds",
    source: "predefined",
    category: "stem",
    cards: [
      { id: 1, term: "Covalent Bond", definition: "Chemical bond formed by sharing electrons between atoms" },
      { id: 2, term: "Ionic Bond", definition: "Chemical bond formed by transfer of electrons between atoms" },
      { id: 3, term: "Mole", definition: "6.022 × 10²³ particles of a substance" },
      { id: 4, term: "pH", definition: "Scale measuring how acidic or basic a solution is" },
      { id: 5, term: "Oxidation", definition: "Loss of electrons in a chemical reaction" },
      { id: 6, term: "Reduction", definition: "Gain of electrons in a chemical reaction" },
      { id: 7, term: "Molarity", definition: "Concentration measured as moles of solute per liter of solution" },
      { id: 8, term: "Exothermic", definition: "Reaction that releases heat energy" },
      { id: 9, term: "Endothermic", definition: "Reaction that absorbs heat energy" },
      { id: 10, term: "Electronegativity", definition: "Tendency of an atom to attract shared electrons" },
    ],
  },
  {
    id: "cs-basics",
    name: "CS Fundamentals",
    description: "Data structures, algorithms, and core concepts",
    source: "predefined",
    category: "stem",
    cards: [
      { id: 1, term: "Algorithm", definition: "Step-by-step procedure for solving a problem" },
      { id: 2, term: "Array", definition: "Ordered collection of elements accessed by index" },
      { id: 3, term: "Linked List", definition: "Data structure where each element points to the next" },
      { id: 4, term: "Stack", definition: "Last-in, first-out (LIFO) data structure" },
      { id: 5, term: "Queue", definition: "First-in, first-out (FIFO) data structure" },
      { id: 6, term: "Binary Search", definition: "Search algorithm that halves the search space each step" },
      { id: 7, term: "Hash Table", definition: "Data structure that maps keys to values using a hash function" },
      { id: 8, term: "Recursion", definition: "Function that calls itself to solve smaller subproblems" },
      { id: 9, term: "Big O Notation", definition: "Describes the upper bound of an algorithm's time or space complexity" },
      { id: 10, term: "Tree", definition: "Hierarchical data structure with a root node and child nodes" },
    ],
  },
  {
    id: "us-history",
    name: "US History",
    description: "Key events, figures, and turning points in American history",
    source: "predefined",
    category: "humanities",
    cards: [
      { id: 1, term: "Declaration of Independence", definition: "1776 document declaring American colonies free from British rule" },
      { id: 2, term: "Manifest Destiny", definition: "Belief that American expansion across the continent was justified and inevitable" },
      { id: 3, term: "Emancipation Proclamation", definition: "1863 executive order by Lincoln freeing enslaved people in Confederate states" },
      { id: 4, term: "New Deal", definition: "FDR's programs to recover from the Great Depression through government intervention" },
      { id: 5, term: "Brown v. Board of Education", definition: "1954 Supreme Court case that declared school segregation unconstitutional" },
      { id: 6, term: "Monroe Doctrine", definition: "Policy opposing European colonialism in the Americas" },
      { id: 7, term: "Reconstruction", definition: "Period after the Civil War focused on rebuilding the South and integrating freed slaves" },
      { id: 8, term: "Louisiana Purchase", definition: "1803 acquisition of territory from France that doubled the size of the US" },
      { id: 9, term: "Civil Rights Act of 1964", definition: "Landmark legislation outlawing discrimination based on race, color, religion, sex, or national origin" },
      { id: 10, term: "Cold War", definition: "Geopolitical tension between the US and Soviet Union from roughly 1947–1991" },
    ],
  },
  {
    id: "philosophy-ethics",
    name: "Philosophy & Ethics",
    description: "Major ethical frameworks, thinkers, and debates",
    source: "predefined",
    category: "argumentative",
    cards: [
      { id: 1, term: "Utilitarianism", definition: "Ethical theory that the best action maximizes overall happiness" },
      { id: 2, term: "Categorical Imperative", definition: "Kant's principle: act only according to rules you'd want to be universal laws" },
      { id: 3, term: "Social Contract", definition: "Theory that people consent to give up freedoms in exchange for social order" },
      { id: 4, term: "Trolley Problem", definition: "Thought experiment about whether it's moral to sacrifice one to save many" },
      { id: 5, term: "Moral Relativism", definition: "View that moral judgments are not universal but vary by culture or individual" },
      { id: 6, term: "Virtue Ethics", definition: "Ethical approach focusing on developing good character traits" },
      { id: 7, term: "Determinism", definition: "Belief that all events are caused by prior events and natural laws" },
      { id: 8, term: "Existentialism", definition: "Philosophy emphasizing individual freedom, choice, and personal responsibility" },
      { id: 9, term: "Empiricism", definition: "Theory that knowledge comes primarily from sensory experience" },
      { id: 10, term: "Stoicism", definition: "Philosophy teaching that virtue and reason lead to true happiness, not external circumstances" },
    ],
  },
  {
    id: "world-politics",
    name: "World Politics & Government",
    description: "Political systems, ideologies, and global affairs",
    source: "predefined",
    category: "argumentative",
    cards: [
      { id: 1, term: "Democracy", definition: "System of government where power is held by the people through elected representatives" },
      { id: 2, term: "Authoritarianism", definition: "System where power is concentrated in a leader or small group without democratic accountability" },
      { id: 3, term: "Socialism", definition: "Economic system where the means of production are owned collectively or by the state" },
      { id: 4, term: "Capitalism", definition: "Economic system based on private ownership and free market competition" },
      { id: 5, term: "United Nations", definition: "International organization founded in 1945 to promote peace and cooperation" },
      { id: 6, term: "NATO", definition: "Military alliance of North American and European countries for collective defense" },
      { id: 7, term: "Sovereignty", definition: "Supreme authority of a state to govern itself without external interference" },
      { id: 8, term: "Globalization", definition: "Increasing interconnection of world economies, cultures, and populations" },
      { id: 9, term: "Federalism", definition: "System dividing power between a central government and regional governments" },
      { id: 10, term: "Propaganda", definition: "Biased information used to promote a political cause or point of view" },
    ],
  },
];
