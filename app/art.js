"use strict";
// Classic script, not a module: the site must open from file:// where the browser blocks module fetches
// (a file:// page has an opaque origin, so `import` fails CORS). Each file attaches one namespace to window.
// Original vector illustrations, drawn from plain geometry here so the site ships no image files and no borrowed
// artwork. Each function returns an SVG string sized to its viewBox; the palette comes from the stylesheet's
// custom properties through currentColor and two soft accent classes, so the art follows the theme.

const WRAP = (inner, label) =>
  `<svg class="art" viewBox="0 0 120 96" role="img" aria-label="${label}" focusable="false">${inner}</svg>`;

const shadow = '<ellipse cx="60" cy="85" rx="34" ry="4.5" fill="rgba(20,22,30,0.13)"/>';

// Earbud: a round head with a stem, mirrored, in an open case behind it.
const earbud = () =>
  WRAP(
    `${shadow}
     <rect x="30" y="14" width="60" height="42" rx="14" fill="var(--art-shell)"/>
     <rect x="34" y="18" width="52" height="34" rx="11" fill="var(--art-shell-2)"/>
     <g transform="translate(0,4)">
       <circle cx="46" cy="46" r="11" fill="var(--art-body)"/>
       <rect x="43" y="52" width="6" height="20" rx="3" fill="var(--art-body)"/>
       <circle cx="46" cy="46" r="5" fill="var(--art-glass)"/>
       <circle cx="74" cy="46" r="11" fill="var(--art-body)"/>
       <rect x="71" y="52" width="6" height="20" rx="3" fill="var(--art-body)"/>
       <circle cx="74" cy="46" r="5" fill="var(--art-glass)"/>
     </g>`,
    'Line drawing of a pair of earbuds and a charging case',
  );

// Over-ear: headband arc with two ear cups.
const overear = () =>
  WRAP(
    `${shadow}
     <path d="M28 62 V44 a32 32 0 0 1 64 0 V62" fill="none" stroke="var(--art-body)" stroke-width="9" stroke-linecap="round"/>
     <rect x="18" y="50" width="16" height="28" rx="8" fill="var(--art-shell)"/>
     <rect x="86" y="50" width="16" height="28" rx="8" fill="var(--art-shell)"/>
     <rect x="24" y="58" width="9" height="20" rx="4.5" fill="var(--art-body)"/>
     <rect x="87" y="58" width="9" height="20" rx="4.5" fill="var(--art-body)"/>`,
    'Line drawing of over-ear headphones',
  );

// Console: a tablet-style handheld with two controllers.
const console = () =>
  WRAP(
    `${shadow}
     <rect x="16" y="26" width="88" height="44" rx="10" fill="var(--art-shell)"/>
     <rect x="36" y="32" width="48" height="32" rx="4" fill="var(--art-glass)"/>
     <circle cx="24" cy="42" r="4" fill="var(--art-body)"/>
     <circle cx="96" cy="42" r="4" fill="var(--art-body)"/>
     <rect x="21" y="54" width="9" height="4" rx="2" fill="var(--art-body)"/>
     <rect x="90" y="54" width="9" height="4" rx="2" fill="var(--art-body)"/>`,
    'Line drawing of a handheld console with Joy-Cons',
  );

// Laptop: open screen and base, with a keyrow hint.
const laptop = () =>
  WRAP(
    `${shadow}
     <rect x="24" y="18" width="72" height="46" rx="4" fill="var(--art-shell)"/>
     <rect x="29" y="23" width="62" height="36" rx="2" fill="var(--art-glass)"/>
     <path d="M16 68 H104 L98 76 H22 Z" fill="var(--art-body)"/>
     <rect x="52" y="70" width="16" height="2.5" rx="1.2" fill="var(--art-shell-2)"/>`,
    'Line drawing of an open laptop',
  );

// Tablet: a screen with a home edge.
const tablet = () =>
  WRAP(
    `${shadow}
     <rect x="30" y="14" width="60" height="66" rx="7" fill="var(--art-shell)"/>
     <rect x="35" y="19" width="50" height="54" rx="3" fill="var(--art-glass)"/>`,
    'Line drawing of a tablet',
  );

// Watch: band, body, crown.
const watch = () =>
  WRAP(
    `${shadow}
     <rect x="50" y="12" width="20" height="18" rx="5" fill="var(--art-shell-2)"/>
     <rect x="50" y="64" width="20" height="18" rx="5" fill="var(--art-shell-2)"/>
     <rect x="38" y="26" width="44" height="42" rx="12" fill="var(--art-body)"/>
     <rect x="44" y="32" width="32" height="30" rx="8" fill="var(--art-glass)"/>
     <rect x="83" y="42" width="4" height="9" rx="2" fill="var(--art-body)"/>`,
    'Line drawing of a smart watch',
  );

// Controller: a gamepad body with two sticks.
const controller = () =>
  WRAP(
    `${shadow}
     <path d="M34 34 h52 a18 18 0 0 1 18 20 a14 14 0 0 1 -25 9 l-6 -7 h-26 l-6 7 a14 14 0 0 1 -25 -9 a18 18 0 0 1 18 -20 z" fill="var(--art-body)"/>
     <circle cx="45" cy="50" r="7" fill="var(--art-glass)"/>
     <circle cx="75" cy="50" r="7" fill="var(--art-glass)"/>`,
    'Line drawing of a game controller',
  );

// License: a key beside a document, for one-time and subscription software alike.
const license = () =>
  WRAP(
    `${shadow}
     <rect x="26" y="16" width="44" height="60" rx="5" fill="var(--art-shell)"/>
     <rect x="33" y="25" width="30" height="3.5" rx="1.8" fill="var(--art-body)"/>
     <rect x="33" y="34" width="24" height="3.5" rx="1.8" fill="var(--art-body)"/>
     <rect x="33" y="43" width="27" height="3.5" rx="1.8" fill="var(--art-body)"/>
     <circle cx="82" cy="58" r="13" fill="none" stroke="var(--art-body)" stroke-width="7"/>
     <rect x="79" y="66" width="6" height="20" rx="2" fill="var(--art-body)"/>
     <rect x="85" y="74" width="8" height="5" rx="2" fill="var(--art-body)"/>`,
    'Line drawing of a licence document and key',
  );

// Server: stacked units with activity lights.
const server = () =>
  WRAP(
    `${shadow}
     <rect x="30" y="14" width="60" height="18" rx="4" fill="var(--art-shell)"/>
     <rect x="30" y="36" width="60" height="18" rx="4" fill="var(--art-shell)"/>
     <rect x="30" y="58" width="60" height="18" rx="4" fill="var(--art-shell)"/>
     <circle cx="80" cy="23" r="2.6" fill="var(--art-accent)"/>
     <circle cx="80" cy="45" r="2.6" fill="var(--art-accent)"/>
     <circle cx="80" cy="67" r="2.6" fill="var(--art-accent)"/>
     <rect x="38" y="20" width="26" height="3" rx="1.5" fill="var(--art-body)"/>
     <rect x="38" y="42" width="26" height="3" rx="1.5" fill="var(--art-body)"/>
     <rect x="38" y="64" width="26" height="3" rx="1.5" fill="var(--art-body)"/>`,
    'Line drawing of a rack of servers',
  );

const monitor = () => WRAP(`${shadow}
  <rect x="17" y="13" width="86" height="53" rx="5" fill="var(--art-body)"/>
  <rect x="22" y="18" width="76" height="43" rx="2" fill="var(--art-glass)"/>
  <path d="M60 66v13m-17 0h34" stroke="var(--art-body)" stroke-width="5" stroke-linecap="round"/>
`, 'Monitor');

const keyboard = () => WRAP(`${shadow}
  <rect x="12" y="27" width="96" height="47" rx="7" fill="var(--art-body)"/>
  <path d="M22 39h76M22 49h76M22 59h19m7 0h25m7 0h18"
    stroke="var(--art-glass)" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 4"/>
`, 'Keyboard');

const ART = { monitor, keyboard, earbud, overear, console, laptop, tablet, watch, controller, license, server };

function art(kind) {
  return (ART[kind] ?? license)();
}

window.CTArt = { art };
