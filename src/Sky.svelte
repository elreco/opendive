<svg class="sky" viewBox="0 0 372 284" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="dusk" x1="0" x2="0" y2="1">
      <stop stop-color="#201b39"/><stop offset=".32" stop-color="#573962"/>
      <stop offset=".62" stop-color="#ca6479"/><stop offset=".81" stop-color="#ffa556"/><stop offset="1" stop-color="#ffce87"/>
    </linearGradient>
    <radialGradient id="haze">
      <stop stop-color="#fff5c3"/><stop offset=".45" stop-color="#ffb764" stop-opacity=".55"/><stop offset="1" stop-color="#ff7966" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sea" x2="0" y2="1">
      <stop stop-color="#ffac7e"/><stop offset=".54" stop-color="#a44f76"/><stop offset="1" stop-color="#422746"/>
    </linearGradient>
    <path id="spark" d="M0-9Q1-1 6 0Q1 1 0 9Q-1 1-6 0Q-1-1 0-9Z"/>
  </defs>
  <path fill="url(#dusk)" d="M0 0h372v284H0z"/>
  <ellipse cx="186" cy="204" rx="215" ry="170" fill="url(#haze)"/>
  {#each [[18,108],[81,72],[33,155],[53,122],[117,57],[138,97],[323,83],[304,119],[353,133],[267,94],[283,162],[98,173],[322,173],[239,63],[185,42],[41,84],[90,149],[285,55],[125,129],[227,92],[335,59],[159,58]] as [cx, cy], i}
    <circle {cx} {cy} r={i%3 === 0 ? 1.4 : .85} fill="#fff8da" opacity={i%2 === 0 ? .9 : .55}/>
  {/each}
  {#each [[79,126,1],[291,96,.86],[307,150,.52],[109,85,.48],[48,171,.43],[255,67,.4]] as [x,y,s], i}
    <use href="#spark" transform={`translate(${x} ${y}) scale(${s})`} fill="#ffefb5" style:animation-delay={-i*.72+'s'}/>
  {/each}
  <path d="M0 158q30 0 46 9h43q10 0 23 5H0M372 142q-16 0-32 6h-23l-14 3h69" fill="#ffd7ae" opacity=".33"/>
  <path d="M0 166l39 23 12 1 19 10 23-5 36 14 16-2 23 9H0M372 165l-21 7-25 16-14-2-26 16-13-4-41 13-38 5h178" fill="#a34e77"/>
  <path d="M0 185l19-6 61 24 11-2 34 15H0M372 181l-20 1-35 22-24 2-36 10h115" fill="#64375e"/>
  <path fill="url(#sea)" d="M0 216h372v68H0z"/>
  <path fill="#ffe5ab" opacity=".8" d="M137 216h103l-58 2h41l-78 3 66 2-13 2 28 1-63 2 41 2-12 3 25 1-61 1 31-4-29-2 20-3-31-2 19-2-29-3 31-1zM142 240h69l-44 3 29 3-48 1 32-4z"/>
  <path d="M0 196q49 16 93 22l20 5H0M372 191l-50 22-71 13h121" fill="#48284c"/>
  <path d="M0 205q21 6 46 19t70 15l41 22H0M372 209q-65 29-91 28l-44 12-29 12h164" fill="#2c1e39"/>
  {#each [[5,222,1.3],[27,224,.8],[50,233,1],[59,234,.54],[80,238,.64],[346,235,1.3],[331,226,.63],[316,235,.95],[291,244,.8],[364,219,1.58],[11,227,.9]] as [x,y,s]}
    <path transform={`translate(${x} ${y}) scale(${s})`} fill="#2c1e39" d="M0-36l-6 15h3l-6 10h4l-7 11h24L5-11h4L3-21h3Z"/>
  {/each}
  <path d="M0 217Q62 226 118 251L201 265Q344 242 372 214V284H0Z" fill="#21192d"/>
</svg>

<style>
  .sky { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none }
  use { animation: shine 3.8s ease-in-out infinite }
  @keyframes shine { 50% { opacity: .35 } }
</style>
