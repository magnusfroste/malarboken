// The content of Målarboken: the pictures, the colours and Kotten's wishes. The engine is app.js.
// Every line Kotten says is a recorded file ljud/<id>.mp3; its text is in ljud/lines.json.

export const APP = {
  title: 'Målarboken med Kotten',
  storageKey: 'malarboken',
  roundLength: 5, // wishes in a round of "Kotten vill ha …"
  maxLevel: 3, // how many colours to choose from in a wish: level + 1
  gallerySize: 30, // the oldest painting goes when there are more
};

// The palette: ten big blobs. `say` is the recorded colour name, spoken when a colour is chosen.
export const COLOURS = [
  { id: 'rod', name: 'röd', hex: '#e53935' },
  { id: 'orange', name: 'orange', hex: '#fb8c00' },
  { id: 'gul', name: 'gul', hex: '#fdd835' },
  { id: 'gron', name: 'grön', hex: '#43a047' },
  { id: 'ljusbla', name: 'ljusblå', hex: '#81d4fa' },
  { id: 'bla', name: 'blå', hex: '#1e64d2' },
  { id: 'lila', name: 'lila', hex: '#8e44ad' },
  { id: 'rosa', name: 'rosa', hex: '#f48fb1' },
  { id: 'brun', name: 'brun', hex: '#8d5a32' },
  { id: 'svart', name: 'svart', hex: '#333038' },
];
export const ERASER = { id: 'sudd', name: 'suddgummi', hex: '#ffffff' };

// The pictures: line art in bilder/ (tools/lineart.py made them from Shipholm `draw` pictures).
export const PICTURES = [
  { id: 'fisk', name: 'Fisken' },
  { id: 'bil', name: 'Bilen' },
  { id: 'hus', name: 'Huset' },
  { id: 'katt', name: 'Katten' },
  { id: 'nalle', name: 'Nallen' },
  { id: 'fjaril', name: 'Fjärilen' },
  { id: 'skog', name: 'Kottens skog' },
  { id: 'blomma', name: 'Blomman' },
  { id: 'snogubbe', name: 'Snögubben' },
  { id: 'dino', name: 'Dinosaurien' },
];

// Kotten's wishes: the picture, the colour Kotten wants and which regions it is about (data-r in the
// picture; 'all' = every region but the background). The rest of the picture comes coloured, so the
// child sees at once what is missing – it blinks.
export const WISHES = [
  { id: 'vill-bla-fisk', picture: 'fisk', colour: 'bla', regions: ['3', '4', '5', '6', '7'] },
  { id: 'vill-rod-bil', picture: 'bil', colour: 'rod', regions: ['0'] },
  { id: 'vill-gul-sol', picture: 'blomma', colour: 'gul', regions: ['1'] },
  { id: 'vill-brun-nalle', picture: 'nalle', colour: 'brun', regions: 'all' },
  { id: 'vill-orange-katt', picture: 'katt', colour: 'orange', regions: 'all' },
  { id: 'vill-lila-fjaril', picture: 'fjaril', colour: 'lila', regions: 'all' },
  { id: 'vill-rott-hus', picture: 'hus', colour: 'rod', regions: ['0'] },
  { id: 'vill-grona-granar', picture: 'skog', colour: 'gron', regions: ['4', '5', '7', '8', '10', '11', '12', '14', '15'] },
  { id: 'vill-rosa-blomma', picture: 'blomma', colour: 'rosa', regions: ['9', '10', '11', '12', '13', '14', '15', '16'] },
  { id: 'vill-ljusbla-himmel', picture: 'skog', colour: 'ljusbla', regions: ['0'] },
  { id: 'vill-gron-dino', picture: 'dino', colour: 'gron', regions: ['6', '7', '8', '9', '10', '11', '12', '13'] },
];

// What Kotten says after a wish came true (one of them, at random)
export const PRAISE = ['ratt-1', 'ratt-2', 'ratt-3'];
export const SAVED = ['klar-1', 'klar-2', 'klar-3'];
