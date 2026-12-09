const pieceUrl = (p) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/Chess_${p.toLowerCase()}${p === p.toUpperCase() ? "l" : "d"}t45.svg`;

const START = [
  "rnbqkbnr", "pppppppp", "........", "........",
  "........", "........", "PPPPPPPP", "RNBQKBNR",
];

let board, whiteTurn, selected, moves, over;

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");

const isWhite = (p) => p !== "." && p === p.toUpperCase();
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function newGame() {
  board = START.map((row) => row.split(""));
  whiteTurn = true;
  selected = null;
  moves = [];
  over = false;
  render();
}

function getMoves(r, c) {
  const p = board[r][c];
  const white = isWhite(p);
  const t = p.toLowerCase();
  const out = [];
  const empty = (rr, cc) => board[rr][cc] === ".";
  const enemy = (rr, cc) => !empty(rr, cc) && isWhite(board[rr][cc]) !== white;

  const slide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) {
        if (empty(rr, cc)) out.push([rr, cc]);
        else { if (enemy(rr, cc)) out.push([rr, cc]); break; }
        rr += dr; cc += dc;
      }
    }
  };

  const step = (dirs) => {
    for (const [dr, dc] of dirs) {
      const rr = r + dr, cc = c + dc;
      if (inside(rr, cc) && (empty(rr, cc) || enemy(rr, cc))) out.push([rr, cc]);
    }
  };

  const straight = [[1,0],[-1,0],[0,1],[0,-1]];
  const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]];

  if (t === "p") {
    const d = white ? -1 : 1;
    const startRow = white ? 6 : 1;
    if (inside(r + d, c) && empty(r + d, c)) {
      out.push([r + d, c]);
      if (r === startRow && empty(r + 2 * d, c)) out.push([r + 2 * d, c]);
    }
    for (const dc of [-1, 1]) {
      if (inside(r + d, c + dc) && enemy(r + d, c + dc)) out.push([r + d, c + dc]);
    }
  }
  if (t === "r") slide(straight);
  if (t === "b") slide(diagonal);
  if (t === "q") slide([...straight, ...diagonal]);
  if (t === "n") step([[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]);
  if (t === "k") step([...straight, ...diagonal]);
  return out;
}

function onSquare(r, c) {
  if (over) return;

  if (selected && moves.some(([mr, mc]) => mr === r && mc === c)) {
    const [sr, sc] = selected;
    const captured = board[r][c];
    let piece = board[sr][sc];
    if (piece.toLowerCase() === "p" && (r === 0 || r === 7)) {
      piece = isWhite(piece) ? "Q" : "q"; // ფაშკა ვეზირად იქცევა
    }
    board[r][c] = piece;
    board[sr][sc] = ".";
    selected = null;
    moves = [];
    if (captured.toLowerCase() === "k") over = true;
    else