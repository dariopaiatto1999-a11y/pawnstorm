/*
 * Piece artwork. "Classic" is the Colin M.L. Burnett SVG set (CC BY-SA 3.0 / GPLv2+, via Wikimedia Commons).
 * "Shaded" is the same silhouettes re-coloured with gradients and a soft shadow (made for Pawnstorm).
 * Injects a stylesheet with .pc.wK, .pc.bQ ... background images.
 */
var PSPieces = (function () {
  'use strict';
  var SVG_HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">';
  var RAW = {
    wK: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path stroke-linejoin="miter" d="M22.5 11.63V6M20 8h5"/><path fill="#fff" stroke-linecap="butt" stroke-linejoin="miter" d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path fill="#fff" d="M12.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"/><path d="M12.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g>',
    wQ: '<g fill="#fff" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path stroke-linecap="butt" d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z"/><path stroke-linecap="butt" d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path fill="none" d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"/></g>',
    wR: '<g fill="#fff" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path stroke-linecap="butt" d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path stroke-linecap="butt" stroke-linejoin="miter" d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path fill="none" stroke-linejoin="miter" d="M11 14h23"/></g>',
    wB: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><g fill="#fff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path stroke-linejoin="miter" d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"/></g>',
    wN: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path fill="#fff" d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path fill="#fff" d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><path fill="#000" d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0zm5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z"/></g>',
    wP: '<path fill="#fff" stroke="#000" stroke-linecap="round" stroke-width="1.5" d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>',
    bK: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path stroke-linejoin="miter" d="M22.5 11.63V6"/><path fill="#000" stroke-linecap="butt" stroke-linejoin="miter" d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path fill="#000" d="M12.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"/><path stroke-linejoin="miter" d="M20 8h5"/><path stroke="#ececec" d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5v2.1-2.1C20 18 10.85 14 6.97 19.85 4.5 25.5 13 29.5 13 29.5"/><path stroke="#ececec" d="M12.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g>',
    bQ: '<g fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><g stroke="none"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/></g><path stroke-linecap="butt" d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path stroke-linecap="butt" d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path fill="none" stroke-linecap="butt" d="M11 38.5a35 35 1 0 0 23 0"/><path fill="none" stroke="#ececec" d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0"/></g>',
    bR: '<g fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path stroke-linecap="butt" d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/><path stroke-linecap="butt" stroke-linejoin="miter" d="M14 29.5v-13h17v13H14z"/><path stroke-linecap="butt" d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z"/><path fill="none" stroke="#ececec" stroke-linejoin="miter" stroke-width="1" d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23"/></g>',
    bB: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><g fill="#000" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path stroke="#ececec" stroke-linejoin="miter" d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"/></g>',
    bN: '<g fill="none" fill-rule="evenodd" stroke="#000" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path fill="#000" d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path fill="#000" d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><path fill="#ececec" stroke="#ececec" d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0zm5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z"/><path fill="#ececec" stroke="none" d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z"/></g>',
    bP: '<path stroke="#000" stroke-linecap="round" stroke-width="1.5" d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>'
  };

  function classic(code) { return SVG_HEAD + RAW[code] + '</svg>'; }

  // Shaded variant: gradient fills, softer outline, drop shadow.
  function shaded(code) {
    var white = code.charAt(0) === 'w';
    var defs = '<defs>' +
      '<linearGradient id="g" x1="0" y1="0" x2="0.35" y2="1">' +
      (white ? '<stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#f1ede4"/><stop offset="1" stop-color="#cfc7b8"/>'
             : '<stop offset="0" stop-color="#6b6966"/><stop offset="0.45" stop-color="#3a3836"/><stop offset="1" stop-color="#191817"/>') +
      '</linearGradient>' +
      '<filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.1" stdDeviation="0.9" flood-color="#000" flood-opacity="0.35"/></filter>' +
      '</defs>';
    var body = RAW[code];
    if (white) body = body.replace(/fill="#fff"/g, 'fill="url(#g)"').replace(/stroke="#000"/g, 'stroke="#2b2a28"');
    else body = body.replace(/fill="#000"(?! stroke="#ececec")/g, 'fill="url(#g)"').replace(/<g stroke="none">/, '<g stroke="none" fill="url(#g)">')
      .replace(/<g fill-rule="evenodd" stroke="#000"/, '<g fill="url(#g)" fill-rule="evenodd" stroke="#000"')
      .replace(/<path stroke="#000" stroke-linecap="round" stroke-width="1.5" d="M22.5 9/, '<path fill="url(#g)" stroke="#000" stroke-linecap="round" stroke-width="1.5" d="M22.5 9');
    return SVG_HEAD + defs + '<g filter="url(#s)">' + body + '</g></svg>';
  }

  // "Modern" set: chunky 3D-style pieces with soft shading, drawn for Pawnstorm (100x100 units).
  var BASE = 'C76.5 72 78.9 74 79.4 77L80.4 82.8C80.8 85.2 79.5 87 77 87L23 87C20.5 87 19.2 85.2 19.6 82.8L20.6 77C21.1 74 23.5 72 26.6 71.4Z';
  var GROOVE = 'M24.5 78.6Q50 82 75.5 78.6';
  var MODERN = {
    P: { body: 'M26.6 71.4C31.5 66.5 35.5 60 37.6 52.5C34.8 51.8 33 50.2 33 48C33 45.5 35.6 43.6 39.6 42.8C36.4 40.2 34.6 36.2 34.6 31.6C34.6 23.1 41.5 16.2 50 16.2C58.5 16.2 65.4 23.1 65.4 31.6C65.4 36.2 63.6 40.2 60.4 42.8C64.4 43.6 67 45.5 67 48C67 50.2 65.2 51.8 62.4 52.5C64.5 60 68.5 66.5 73.4 71.4' + BASE,
      lines: 'M39.6 42.8Q50 45.8 60.4 42.8M37.6 52.5Q50 55.2 62.4 52.5' ,
      shine: 'M40.6 25.2C42.6 21.4 46.4 19.2 50.4 19.3C46.6 21.2 43.8 24.4 42.6 28.6ZM40.8 56.5C39.2 61.6 36.6 65.8 33.4 69.2C35.6 69.5 37.6 69.2 39.2 68.5C41 64.4 42.2 60.3 42.9 55.9Z' },
    R: { body: 'M26.6 71.4C30.5 67 32.5 62 33.2 56L34.6 38.5C31.4 38 29.4 36.4 29.4 34L29.4 20.5C29.4 19.1 30.5 18 31.9 18L37.2 18C38.6 18 39.7 19.1 39.7 20.5L39.7 24.5L44.3 24.5L44.3 20.5C44.3 19.1 45.4 18 46.8 18L53.2 18C54.6 18 55.7 19.1 55.7 20.5L55.7 24.5L60.3 24.5L60.3 20.5C60.3 19.1 61.4 18 62.8 18L68.1 18C69.5 18 70.6 19.1 70.6 20.5L70.6 34C70.6 36.4 68.6 38 65.4 38.5L66.8 56C67.5 62 69.5 67 73.4 71.4' + BASE,
      lines: 'M30 30.6Q50 32.6 70 30.6M34.6 38.5Q50 40.2 65.4 38.5M33.2 56Q50 59 66.8 56',
      shine: 'M38.4 41.5L39.4 55C39.6 60 38.2 64.8 35.6 68.8C37.6 69.1 39.6 68.8 41.1 68C42.6 63.4 43.1 58.5 42.8 54L41.8 41.5ZM31.8 20.6H37.3V23.2H31.8Z' },
    B: { body: 'M26.6 71.4C31.5 67 35.5 62 37.4 56.2C34.8 55.5 33.2 54 33.2 51.8C33.2 49.6 35 48 38 47.3C34.4 44 32.8 39.5 33.6 34.5C35 26.5 41.5 20.5 47.3 17.6C46.2 16.6 45.6 15.2 45.6 13.7C45.6 11.1 47.6 9 50 9C52.4 9 54.4 11.1 54.4 13.7C54.4 15.2 53.8 16.6 52.7 17.6C58.5 20.5 65 26.5 66.4 34.5C67.2 39.5 65.6 44 62 47.3C65 48 66.8 49.6 66.8 51.8C66.8 54 65.2 55.5 62.6 56.2C64.5 62 68.5 67 73.4 71.4' + BASE,
      lines: 'M38 47.3Q50 50.2 62 47.3M37.4 56.2Q50 58.9 62.6 56.2M47.3 17.6Q50 18.8 52.7 17.6',
      slit: 'M57 26.5L48.6 37.6',
      shine: 'M38.2 33.4C39.2 27.8 43.2 23.2 47.8 20.9C43.6 24.6 41.2 29.6 41 35.2ZM47.2 11.8C47.9 10.7 48.9 10.2 50 10.2C49.1 11 48.6 11.9 48.5 13ZM41 59C39.3 63.2 36.8 66.6 34 69.3C36.2 69.6 38 69.3 39.4 68.6C41 65.4 42.2 62.2 42.8 58.6Z' },
    N: { body: 'M26.6 71.4C30.6 66.4 33.6 61.8 36 57C33.2 56.3 30.2 55.2 27.6 53.4C24.6 54.2 21.4 53.4 19.8 51C18.2 48.4 18.6 45 20.8 42.4C25.2 37.6 30.8 32.6 35.2 26.6C37.8 23 41 19.8 45 17.6L44.2 10.8C44 9.4 45.4 8.4 46.6 9.2L52.6 14.4C62.4 15.6 70.4 21.8 74.2 31.4C77.8 40.6 78.2 54.4 75.2 64.2C74.6 66.6 74 69.2 73.4 71.4' + BASE,
      lines: 'M20.8 49.6Q24.6 49.9 28.2 48.2M36 57C39.5 52 41.6 46.6 41.7 41M53.6 16.6C61.6 19 67.6 25 70.1 33.5C72.3 41 72.6 49.6 71.1 58',
      eye: 'M34.8 29.4C35.8 27.4 38 26.4 40.2 27C39.4 29 37.2 30.2 34.8 29.4Z',
      nostril: 'M23.2 45.6a1.6 1.4 0 1 0 3.2 0a1.6 1.4 0 1 0 -3.2 0Z',
      shine: 'M37.6 25.2C39.8 21.6 43 19.4 46.6 18.4C44 20.8 42.2 23.6 41.2 26.8ZM55.8 18.6C61.8 21.4 66 26 68 31.6C64.6 27.6 60.6 24.2 55.2 21.2ZM40.8 58.4C39.2 62.6 36.8 66 33.8 69.2C36 69.5 37.9 69.2 39.4 68.5C41 65.3 42.3 62 42.9 58.3Z' },
    Q: { body: 'M26.6 71.4C31.2 67.2 34.6 62.6 36.2 57.6C33.8 56.8 32.2 55.2 32.2 53.2C32.2 51.6 33.2 50.4 34.8 49.8L23.5 28.5L32.6 41L36.2 22.8L43.6 39.6L50 20.2L56.4 39.6L63.8 22.8L67.4 41L76.5 28.5L65.2 49.8C66.8 50.4 67.8 51.6 67.8 53.2C67.8 55.2 66.2 56.8 63.8 57.6C65.4 62.6 68.8 67.2 73.4 71.4' + BASE,
      balls: [[23.5, 26, 4.4], [36.2, 20.4, 4.4], [50, 17.6, 4.8], [63.8, 20.4, 4.4], [76.5, 26, 4.4]],
      lines: 'M34.8 49.8Q50 53.2 65.2 49.8M36.2 57.6Q50 60.6 63.8 57.6',
      shine: 'M29.4 34.6L34.6 45.8L36.6 46L33.6 38.6ZM40.8 59.6C39.2 63.4 36.8 66.8 33.8 69.3C36 69.6 37.9 69.3 39.4 68.6C41 65.6 42.2 62.6 42.8 59.4Z' },
    K: { body: 'M26.6 71.4C31.2 67.2 34.6 62.6 36.2 57.6C33.6 56.8 32 55.2 32 53C32 51.4 32.9 50.2 34.4 49.6C29.2 45.4 24.6 39.6 25.2 33.8C25.8 28 31.4 25.2 36.8 26.6C40.8 27.6 43.8 30.4 45.6 33.4C46.2 27.6 47.6 23.8 50 21.6C52.4 23.8 53.8 27.6 54.4 33.4C56.2 30.4 59.2 27.6 63.2 26.6C68.6 25.2 74.2 28 74.8 33.8C75.4 39.6 70.8 45.4 65.6 49.6C67.1 50.2 68 51.4 68 53C68 55.2 66.4 56.8 63.8 57.6C65.4 62.6 68.8 67.2 73.4 71.4' + BASE,
      cross: 'M46.8 3.8H53.2V9.4H58.8V15.6H53.2V22.4H46.8V15.6H41.2V9.4H46.8Z',
      lines: 'M34.4 49.6Q50 53.2 65.6 49.6M36.2 57.6Q50 60.6 63.8 57.6M45.6 33.4C46.6 39 47.9 44.2 50 50.6C52.1 44.2 53.4 39 54.4 33.4',
      shine: 'M28.8 34.6C29.4 30.6 32.8 28.6 36.4 29.2C33.4 30.8 31.4 33.4 31 37.2ZM40.8 59.6C39.2 63.4 36.8 66.8 33.8 69.3C36 69.6 37.9 69.3 39.4 68.6C41 65.6 42.2 62.6 42.8 59.4Z' }
  };
  function modern(code) {
    var white = code.charAt(0) === 'w', d = MODERN[code.charAt(1)];
    var outline = white ? '#36332f' : '#0d0d0c', detail = white ? '#9a948a' : '#8f8a83', shineOp = white ? 0.9 : 0.26;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>' +
      '<linearGradient id="f" x1="0" y1="0" x2="1" y2="0.45">' +
      (white ? '<stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#f6f3ee"/><stop offset="1" stop-color="#c7c1b6"/>'
             : '<stop offset="0" stop-color="#77736d"/><stop offset="0.4" stop-color="#46433f"/><stop offset="1" stop-color="#1e1d1b"/>') +
      '</linearGradient>' +
      '<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="' + (white ? 0.13 : 0.3) + '"/></linearGradient>' +
      '<filter id="sh" x="-15%" y="-15%" width="130%" height="135%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.3" flood-color="#000" flood-opacity="0.38"/></filter>' +
      '</defs><g filter="url(#sh)" stroke-linejoin="round" stroke-linecap="round" transform="translate(50 48) scale(1.06) translate(-50 -48)">';
    var shape = function (dd) { return '<path d="' + dd + '" fill="url(#f)" stroke="' + outline + '" stroke-width="2.6"/><path d="' + dd + '" fill="url(#v)"/>'; };
    if (d.cross) s += shape(d.cross);
    s += shape(d.body);
    if (d.balls) d.balls.forEach(function (b) {
      var c = 'M' + (b[0] - b[2]) + ' ' + b[1] + 'a' + b[2] + ' ' + b[2] + ' 0 1 0 ' + (2 * b[2]) + ' 0a' + b[2] + ' ' + b[2] + ' 0 1 0 ' + (-2 * b[2]) + ' 0Z';
      s += shape(c) + '<circle cx="' + (b[0] - b[2] * 0.35) + '" cy="' + (b[1] - b[2] * 0.35) + '" r="' + (b[2] * 0.32) + '" fill="#fff" opacity="' + shineOp + '"/>';
    });
    s += '<path d="' + d.lines + ' ' + GROOVE + '" fill="none" stroke="' + detail + '" stroke-width="2" opacity="' + (white ? 0.85 : 0.6) + '"/>';
    if (d.slit) s += '<path d="' + d.slit + '" fill="none" stroke="' + (white ? '#5a554d' : '#c9c4bb') + '" stroke-width="3" opacity="' + (white ? 0.9 : 0.7) + '"/>';
    if (d.eye) s += '<path d="' + d.eye + '" fill="' + (white ? '#36332f' : '#e9e5de') + '"/>';
    if (d.nostril) s += '<path d="' + d.nostril + '" fill="' + (white ? '#5a554d' : '#c9c4bb') + '" opacity="0.8"/>';
    s += '<path d="' + d.shine + '" fill="#fff" opacity="' + shineOp + '"/>';
    return s + '</g></svg>';
  }

  var SETS = { modern: modern, classic: classic, shaded: shaded };
  var CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];
  var cache = {};

  function uri(set, code) {
    var key = set + code;
    if (!cache[key]) cache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent((SETS[set] || classic)(code));
    return cache[key];
  }

  function css(set) {
    return CODES.map(function (c) { return '.pc.' + c + ',.pcimg.' + c + '{background-image:url("' + uri(set, c) + '")}'; }).join('\n');
  }

  var styleEl = null;
  function apply(set) {
    if (typeof document === 'undefined') return;
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'piece-set'; document.head.appendChild(styleEl); }
    styleEl.textContent = css(set);
  }

  return { apply: apply, uri: uri, sets: Object.keys(SETS), CODES: CODES };
})();
