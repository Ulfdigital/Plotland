// Plotland – alles, was man auf ein Feld setzen kann. Preis in Talern, freigeschaltet ab Level.
// kind: ground = Boden (liegt unter allem), thing = Gegenstand/Gebäude auf dem Feld.
// income: Taler je Stunde, die ein Gebäude einbringt (höchstens 24 Stunden sammeln sich an).
export const ITEMS = [
  // Boden
  {id: 'grass', name: 'Wiese', kind: 'ground', cost: 0, level: 1, group: 'Boden'},
  {id: 'path', name: 'Weg', kind: 'ground', cost: 5, level: 1, group: 'Boden'},
  {id: 'sand', name: 'Sand', kind: 'ground', cost: 5, level: 1, group: 'Boden'},
  {id: 'tiles', name: 'Pflaster', kind: 'ground', cost: 15, level: 3, group: 'Boden'},
  {id: 'water', name: 'Teich', kind: 'ground', cost: 30, level: 2, group: 'Boden'},
  {id: 'field', name: 'Beet', kind: 'ground', cost: 10, level: 2, group: 'Boden'},
  // Natur
  {id: 'flowers', name: 'Blumen', kind: 'thing', cost: 10, level: 1, group: 'Natur', xp: 3},
  {id: 'bush', name: 'Busch', kind: 'thing', cost: 15, level: 1, group: 'Natur', xp: 3},
  {id: 'tree', name: 'Baum', kind: 'thing', cost: 25, level: 1, group: 'Natur', xp: 5},
  {id: 'pine', name: 'Tanne', kind: 'thing', cost: 30, level: 2, group: 'Natur', xp: 5},
  {id: 'apple', name: 'Apfelbaum', kind: 'thing', cost: 60, level: 3, group: 'Natur', xp: 8, income: 2},
  {id: 'palm', name: 'Palme', kind: 'thing', cost: 80, level: 4, group: 'Natur', xp: 10},
  {id: 'sunflower', name: 'Sonnenblumen', kind: 'thing', cost: 20, level: 2, group: 'Natur', xp: 4},
  // Deko
  {id: 'fence', name: 'Zaun', kind: 'thing', cost: 8, level: 1, group: 'Deko', xp: 2},
  {id: 'bench', name: 'Bank', kind: 'thing', cost: 30, level: 1, group: 'Deko', xp: 5},
  {id: 'lamp', name: 'Laterne', kind: 'thing', cost: 35, level: 2, group: 'Deko', xp: 5},
  {id: 'mailbox', name: 'Briefkasten', kind: 'thing', cost: 20, level: 1, group: 'Deko', xp: 3},
  {id: 'fountain', name: 'Brunnen', kind: 'thing', cost: 250, level: 5, group: 'Deko', xp: 30},
  {id: 'statue', name: 'Statue', kind: 'thing', cost: 400, level: 7, group: 'Deko', xp: 45},
  {id: 'swing', name: 'Schaukel', kind: 'thing', cost: 120, level: 4, group: 'Deko', xp: 15},
  // Gebäude
  {id: 'tent', name: 'Zelt', kind: 'thing', cost: 40, level: 1, group: 'Gebäude', xp: 8},
  {id: 'hut', name: 'Hütte', kind: 'thing', cost: 120, level: 1, group: 'Gebäude', xp: 20, income: 3},
  {id: 'house', name: 'Haus', kind: 'thing', cost: 300, level: 2, group: 'Gebäude', xp: 40, income: 6},
  {id: 'cafe', name: 'Café', kind: 'thing', cost: 600, level: 3, group: 'Gebäude', xp: 70, income: 12},
  {id: 'shop', name: 'Laden', kind: 'thing', cost: 900, level: 4, group: 'Gebäude', xp: 100, income: 18},
  {id: 'villa', name: 'Villa', kind: 'thing', cost: 2000, level: 6, group: 'Gebäude', xp: 200, income: 30},
  {id: 'tower', name: 'Turm', kind: 'thing', cost: 3500, level: 8, group: 'Gebäude', xp: 320, income: 45},
  {id: 'lighthouse', name: 'Leuchtturm', kind: 'thing', cost: 6000, level: 10, group: 'Gebäude', xp: 500, income: 70},
];
export const item = id => ITEMS.find(x => x.id === id) || null;
export const GROUPS = ['Gebäude', 'Natur', 'Deko', 'Boden'];
export const REFUND = 0.5;   // Abreißen gibt die Hälfte zurück

/** Einnahmen eines Grundstücks je Stunde. tiles: {"x,y": {g, t}} */
export function incomeOf(tiles) { let s = 0; for (const v of Object.values(tiles || {})) { const it = v?.t && item(v.t); if (it?.income) s += it.income; } return s; }
/** Wert eines Grundstücks (für Ranglisten und den Titel). */
export function valueOf(tiles) { let s = 0; for (const v of Object.values(tiles || {})) { for (const id of [v?.g, v?.t]) { const it = id && item(id); if (it) s += it.cost; } } return s; }
