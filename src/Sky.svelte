<script lang="ts">
  import type { Scene } from './model';
  let { scene, x = 0, y = 0 }: { scene: Scene; x?: number; y?: number } = $props();
  const pineRows = [
    [
      [-4, 212, 1.3],
      [13, 204, 1],
      [26, 207, 1.1],
      [39, 216, 0.68],
      [54, 216, 0.98],
      [61, 215, 0.54],
      [73, 217, 0.82],
      [90, 218, 0.5],
      [99, 219, 0.58],
      [115, 220, 0.34],
      [297, 221, 0.61],
      [303, 219, 0.72],
      [309, 217, 0.51],
      [320, 218, 0.62],
      [329, 217, 0.94],
      [372, 210, 1.03],
      [380, 211, 0.62],
      [392, 211, 1.32],
      [408, 212, 1.56],
    ],
    [
      [-8, 231, 2.4],
      [9, 227, 1.55],
      [27, 234, 1.25],
      [48, 234, 0.86],
      [54, 237, 1.12],
      [72, 241, 0.71],
      [81, 240, 0.42],
      [325, 255, 0.92],
      [349, 239, 1.42],
      [361, 244, 1.15],
      [378, 237, 1.7],
      [399, 237, 2.15],
    ],
    [
      [-5, 273, 2.9],
      [21, 267, 1.98],
      [38, 264, 1.65],
      [51, 277, 1.1],
      [75, 278, 1.22],
      [88, 277, 0.74],
      [97, 285, 0.93],
      [114, 292, 0.7],
      [129, 287, 0.69],
      [147, 293, 0.46],
      [308, 282, 0.95],
      [322, 277, 0.66],
      [335, 281, 1.26],
      [346, 275, 0.94],
      [359, 267, 1.35],
      [375, 269, 2.1],
      [396, 265, 2.64],
      [416, 259, 3],
    ],
  ];
</script>

<svg class="sky" data-scene={scene} viewBox="0 0 404 320" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="twilight" x1="0" x2="0" y2="1">
      <stop stop-color="var(--zenith)" /><stop offset=".31" stop-color="var(--sky)" />
      <stop offset=".61" stop-color="var(--horizon)" /><stop offset=".76" stop-color="var(--sun)" />
    </linearGradient>
    <radialGradient id="glow">
      <stop stop-color="var(--sun)" stop-opacity=".85" /><stop
        offset="1"
        stop-color="var(--sun)"
        stop-opacity="0"
      />
    </radialGradient>
    <linearGradient id="water" x2="0" y2="1">
      <stop stop-color="var(--sun)" /><stop offset=".55" stop-color="var(--horizon)" /><stop
        offset="1"
        stop-color="var(--ridge)"
      />
    </linearGradient>
    <linearGradient id="fade" x2="0" y2="1">
      <stop stop-color="var(--paper)" stop-opacity="0" /><stop offset="1" stop-color="var(--paper)" />
    </linearGradient>
    <path id="star" d="M0-9Q1-1 6 0Q1 1 0 9Q-1 1-6 0Q-1-1 0-9Z" />
    <path
      id="pine"
      d="M0-43l-5 15 3-1-6 11 4-2-7 12 5-2-9 12h12l1 5h4l1-5h12l-9-12 5 2-7-12 4 2-6-11 3 1Z"
    />
    <path id="cloud" d="M0 9q8-5 22-4q14-8 26-4q12-1 18 2q17-1 27 3l18 3Z" />
  </defs>
  <rect width="404" height="320" fill="url(#twilight)" />
  <ellipse cx="198" cy="210" rx="211" ry="138" fill="url(#glow)" />
  <g style:transform={`translate(${-x * 0.24}px,${-y * 0.24}px)`}>
    {#each Array(46) as _, i}
      <circle
        cx={(i * 61 + 13) % 396}
        cy={63 + ((i * 37 + i * i * 7) % 115)}
        r={i % 4 === 0 ? 1.24 : 0.74}
        fill="#fff3cd"
        opacity={i % 3 === 0 ? 0.9 : 0.58}
      />
    {/each}
    {#each [[86, 142, 0.9], [313, 105, 1.15], [351, 132, 0.48], [290, 74, 0.45], [110, 74, 0.56], [40, 124, 0.46], [302, 169, 0.76], [263, 91, 0.55], [100, 182, 0.57], [341, 78, 0.4]] as [a, b, s], i}
      <use
        href="#star"
        transform={`translate(${a} ${b}) scale(${s})`}
        fill="#fff4c4"
        style:animation-delay={-i * 0.56 + 's'}
        class="star"
      />
    {/each}
    <circle cx="64" cy="86" r="44" fill="url(#glow)" opacity=".34" />
    {#if scene === 'dawn'}
      <circle cx="64" cy="86" r="13" fill="#ffefb4" />
    {:else}
      <path d="M69 70a16 16 0 1 0 10 24a15.7 15.7 0 0 1-10-24" fill="#ffedb6" />
      <use href="#star" transform="translate(78 78) scale(.47)" fill="#fff6d5" />
    {/if}
    <g class="meteor">
      <path d="M342 43l50-18-47 20" fill="#ffebc1" opacity=".52" />
      <circle cx="342" cy="44" r="2" fill="#fff5c3" />
    </g>
  </g>
  <g class="clouds" fill="var(--sun)">
    <use href="#cloud" x="-14" y="146" />
    <use href="#cloud" x="48" y="154" opacity=".66" />
    <use href="#cloud" x="351" y="123" />
    <use href="#cloud" x="305" y="151" opacity=".55" />
  </g>
  <path
    d="M0 143l22 10 39 34 21-12 48 24 31 5 39 20H0ZM404 132l-44 30-8-1-28 25-15-7-62 30-45 15h202"
    fill="var(--ridge)"
    opacity=".62"
  />
  <path
    d="M362 160l-18 25 17-11 5 3 22-18-6 12 22-9v-30ZM0 143l22 10 33 29-19-9 4 9-24-19-16 4"
    fill="var(--horizon)"
  />
  <path
    d="M0 163l35 18 21 5 12 8 20-5 37 16 20-1 41 20H0ZM404 156l-23 23-26 9-11 7-30 4-13 9-32 4-24 13H404Z"
    fill="var(--ridge)"
  />
  <g fill="var(--far)">
    <path d="M0 194l55 14 29 1 76 16H0ZM404 183l-17 11-27 4-19 10-45 9-34 7h142Z" />
    {#each pineRows[0] as [a, b, s]}<use
        href="#pine"
        transform={`translate(${a} ${b}) scale(${s * 0.6})`}
      />{/each}
  </g>
  <path fill="url(#water)" d="M0 222h404v98H0z" />
  <g opacity=".6" fill="var(--sun)">
    {#each Array(23) as _, i}
      <rect
        x={127 + ((i * 61) % 138)}
        y={225 + i * 2.9}
        width={7 + ((i * 83) % 44)}
        height={(i % 3) + 1}
        rx="2"
        class="ripple"
        style:animation-delay={-0.65 * i + 's'}
      />
    {/each}
  </g>
  <g class="mid" fill="var(--middle)" style:transform={`translate(${-x * 0.52}px,0)`}>
    <path
      d="M-12 206Q28 215 70 217Q117 217 162 231L-12 237ZM416 195Q374 211 353 212Q292 212 261 229L416 233Z"
    />
    {#each pineRows[1] as [a, b, s]}<use
        href="#pine"
        transform={`translate(${a} ${b}) scale(${s * 0.73})`}
      />{/each}
    <g transform="translate(74 201)">
      <path d="M2 19V6l10-9L22 7v12ZM22 7h17v12H22ZM27-4h5v9h-5" />
      <path d="M-2 7L11-5h19l13 12H21l-10-9L1 8Z" fill="var(--far)" />
      <path d="M7 9h3v6H7zm5 0h3v6h-3zm15 0h6v5h-6Z" fill="#ffce71" />
      <circle cx="11" cy="12" r="13" fill="url(#glow)" opacity=".39" />
      {#each [0, 1, 2] as i}<circle
          class="smoke"
          cx="30"
          cy="-6"
          r="3"
          fill="#ffe2cf"
          style:animation-delay={-i * 1.6 + 's'}
        />{/each}
    </g>
  </g>
  <g fill="var(--paper)" style:transform={`translate(${-x}px,0)`} class="front">
    <path d="M-20 210Q43 235 74 245Q130 258 173 280Q211 295 281 274Q364 246 426 222V330H-20Z" />
    {#each pineRows[2] as [a, b, s]}<use
        href="#pine"
        transform={`translate(${a} ${b}) scale(${s})`}
      />{/each}
  </g>
  <path fill="url(#fade)" d="M0 247h404v48H0z" />
  {#each [[38, 199], [65, 243], [126, 254], [338, 218], [292, 240], [363, 251], [105, 224], [322, 266]] as [a, b], i}
    <circle
      cx={a}
      cy={b}
      r={i % 2 ? 1.9 : 1.4}
      fill="#fff2a1"
      class="firefly"
      style:animation-delay={-i * 1.65 + 's'}
    />
  {/each}
</svg>

<style>
  .sky {
    --zenith: #211a41;
    --sky: #674481;
    --horizon: #fe9171;
    --sun: #ffda8b;
    --ridge: #af5577;
    --far: #793c67;
    --middle: #432757;
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    pointer-events: none;
  }
  .sky[data-scene='night'] {
    --zenith: #101830;
    --sky: #25316e;
    --horizon: #7854b9;
    --sun: #ffc4b3;
    --ridge: #59448d;
    --far: #393779;
    --middle: #252551;
  }
  .sky[data-scene='dawn'] {
    --zenith: #183659;
    --sky: #348fac;
    --horizon: #ffb48e;
    --sun: #fff6ba;
    --ridge: #907b91;
    --far: #42607d;
    --middle: #273c58;
  }
  .mid,
  .front {
    transition: transform 0.65s ease-out;
  }
  .star {
    animation: shine 3.9s ease-in-out infinite;
  }
  .meteor {
    opacity: 0;
    animation: meteor 14s 1.8s infinite;
  }
  .clouds {
    opacity: 0.28;
    animation: pass 48s ease-in-out infinite alternate;
  }
  .smoke {
    opacity: 0;
    animation: smoke 4.8s ease-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
  .ripple {
    animation: ripple 6.4s ease-in-out infinite alternate;
  }
  .firefly {
    animation: drift 8.6s ease-in-out infinite;
    opacity: 0.72;
  }
  @keyframes shine {
    50% {
      opacity: 0.25;
    }
  }
  @keyframes meteor {
    0% {
      opacity: 0;
      transform: translate(30px, -12px);
    }
    1.4% {
      opacity: 0.95;
    }
    6%,
    100% {
      opacity: 0;
      transform: translate(-170px, 72px);
    }
  }
  @keyframes pass {
    from {
      transform: translateX(-22px);
    }
    to {
      transform: translateX(42px);
    }
  }
  @keyframes smoke {
    15% {
      opacity: 0.45;
    }
    to {
      opacity: 0;
      transform: translate(-7px, -24px) scale(2.6);
    }
  }
  @keyframes ripple {
    from {
      opacity: 0.25;
    }
    to {
      transform: translateX(-23px);
      opacity: 1;
    }
  }
  @keyframes drift {
    0%,
    100% {
      opacity: 0.16;
    }
    32% {
      transform: translate(-9px, 7px);
      opacity: 1;
    }
    67% {
      transform: translate(7px, -14px);
      opacity: 0.69;
    }
  }
</style>
