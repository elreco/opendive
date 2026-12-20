<script lang="ts">
  import type { Mood } from './model';
  let {
    x = 0,
    y = 0,
    mood = 'idle',
    burst = 0,
    meter = 0,
  }: {
    x?: number;
    y?: number;
    mood?: Mood;
    burst?: number;
    meter?: number;
  } = $props();
  const smiling = $derived(mood === 'happy' || mood === 'done');
  const asleep = $derived(mood === 'focus' || mood === 'sleep');
</script>

<svg class="ghost" data-mood={mood} viewBox="0 0 240 235" aria-hidden="true">
  <defs>
    <radialGradient id="fur" cx=".35" cy=".29" r=".75">
      <stop stop-color="#fff" /><stop offset=".47" stop-color="#fffdf8" />
      <stop offset=".74" stop-color="#f2e7ff" /><stop offset=".9" stop-color="#c1a6ed" />
      <stop offset="1" stop-color="#ffdcbe" />
    </radialGradient>
    <linearGradient id="paw" x2=".28" y2="1">
      <stop stop-color="#fff" /><stop offset=".55" stop-color="#fff6f5" /><stop
        offset=".93"
        stop-color="#d8bef5"
      />
      <stop offset="1" stop-color="#fff2df" />
    </linearGradient>
    <linearGradient id="shell" x1=".2" y1="0" x2=".77" y2="1">
      <stop stop-color="var(--shine)" /><stop offset=".34" stop-color="var(--cap)" />
      <stop offset=".78" stop-color="var(--accent)" /><stop offset="1" stop-color="var(--deep)" />
    </linearGradient>
    <linearGradient id="cushion" x2="0" y2="1">
      <stop stop-color="#924967" /><stop offset=".6" stop-color="#452342" /><stop
        offset="1"
        stop-color="#723e65"
      />
    </linearGradient>
    <linearGradient id="iris" x2="0" y2="1">
      <stop stop-color="#170f2d" /><stop offset=".7" stop-color="#382044" /><stop
        offset="1"
        stop-color="#72416c"
      />
    </linearGradient>
    <radialGradient id="cheek">
      <stop stop-color="#ff908d" /><stop offset=".5" stop-color="#ffa097" stop-opacity=".85" />
      <stop offset="1" stop-color="#ffb5a4" stop-opacity="0" />
    </radialGradient>
    <path id="heart" d="M0 9C-24-3-7-15 0-7C7-15 24-3 0 9" />
    <path id="glint" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z" />
  </defs>
  <g class="float">
    <g class="body">
      <path d="M46 111C27-4 213-4 194 111" fill="none" stroke="#984364" stroke-width="17" />
      <path d="M46 108C27-9 213-9 194 108" fill="none" stroke="url(#shell)" stroke-width="16" />
      <path
        d="M59 55Q83 19 135 23"
        fill="none"
        stroke="#fff4cc"
        stroke-width="3.3"
        stroke-linecap="round"
        opacity=".8"
      />
      <g class="sheet">
        <path
          d="M49 103C49 11 190 10 191 103C192 151 194 160 204 176C212 193 197 207 181 197C170 191 168 183 156 197Q139 218 123 202C115 194 110 196 104 202C90 216 79 208 69 196C60 185 54 201 43 200C28 198 25 187 35 171C47 152 48 129 49 103Z"
          fill="url(#fur)"
          stroke="#fff2d6"
          stroke-width="2.1"
        />
        <path
          d="M67 79Q78 57 99 53"
          opacity=".97"
          stroke="#fff"
          stroke-width="8"
          fill="none"
          stroke-linecap="round"
        />
        <path
          d="M35 185Q34 203 48 197M80 203Q90 212 99 202M135 206Q143 211 153 197M190 198Q208 199 204 181"
          fill="none"
          stroke="#fff9db"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>
      <g class="face" style:transform={`translate(${asleep ? 0 : x}px, ${asleep ? 2 : y}px)`}>
        {#each [80, 160] as cx}
          <ellipse {cx} cy="128" rx="18" ry="11" fill="url(#cheek)" />
          <path
            d={`M${cx - 5} 126l-1 3m6-3-1 3m6-3-1 3`}
            stroke="#fff3da"
            stroke-width="1.7"
            stroke-linecap="round"
            opacity=".73"
          />
        {/each}
        {#if smiling || asleep}
          <path
            d={smiling ? 'M83 112q9-17 18 0m38 0q9-17 18 0' : 'M83 111q9 10 18 0m38 0q9 10 18 0'}
            stroke="#352046"
            fill="none"
            stroke-width="4.8"
            stroke-linecap="round"
          />
        {:else}
          <g class="eyes" fill="url(#iris)">
            {#each [92, 148] as cx}
              <ellipse {cx} cy="109" rx="8.7" ry="12.2" />
              <ellipse cx={cx - 2.1} cy="104.3" rx="3.3" ry="3.1" fill="#fff" />
              <circle cx={cx + 3} cy="113.7" r="1.5" fill="#f3d9ff" />
            {/each}
          </g>
        {/if}
        {#if mood === 'think' || mood === 'sleep'}
          <ellipse cx="120" cy="124" rx="4" ry="4.8" fill="#352046" />
        {:else if mood === 'talk' || smiling}
          <g class="mouth">
            <path d="M109 121Q120 124 131 121C130 141 110 141 109 121" fill="#42223f" />
            <path d="M112 132Q120 126 128 132Q120 142 112 132" fill="#ff8591" />
          </g>
        {:else}
          <path
            d="M111 122q9 12 18 0"
            fill="none"
            stroke="#352046"
            stroke-width="4.4"
            stroke-linecap="round"
          />
        {/if}
      </g>
      {#each [false, true] as right}
        <g transform={right ? 'translate(240 0) scale(-1 1)' : ''}>
          <g class={['hand', { right }]}>
            <path
              d="M73 151C63 136 42 133 29 143C18 154 30 166 48 165C60 164 68 160 73 151Z"
              fill="url(#paw)"
            />
            <path
              d="M32 149Q37 143 44 143"
              stroke="white"
              fill="none"
              stroke-width="3"
              stroke-linecap="round"
            />
          </g>
          <g class="pad" style:transform={`rotate(6deg) scale(${1 + meter * 0.055})`}>
            <rect x="36" y="77" width="25" height="58" rx="12" fill="url(#cushion)" />
            <rect
              x="24"
              y="81"
              width="28"
              height="49"
              rx="12"
              fill="url(#shell)"
              stroke="var(--shine)"
              stroke-width="1.7"
            />
            <rect x="27" y="87" width="18" height="36" rx="9" fill="var(--cap)" opacity=".48" />
            <path
              d="M30 98Q30 89 36 88"
              stroke="#fff0ca"
              stroke-width="3.5"
              fill="none"
              stroke-linecap="round"
            />
            <use href="#glint" transform="translate(36 107) scale(.8)" fill="#fff5c9" />
          </g>
        </g>
      {/each}
    </g>
    {#if mood === 'think'}
      <g fill="#fff2c5">
        {#each [0, 1, 2] as i}<circle
            class="beat"
            cx={184 + i * 13}
            cy={48 - i * 5}
            r={3 + i}
            style:animation-delay={i * 0.14 + 's'}
          />{/each}
      </g>
    {:else if mood === 'sleep'}
      <g fill="#fff7df" font-weight="800" font-size="21">
        <text class="zzz" x="183" y="58">z</text><text
          class="zzz"
          style:animation-delay="-.9s"
          x="194"
          y="43"
        >
          Z
        </text>
      </g>
    {:else if mood === 'listen' || mood === 'talk'}
      {#each [-1, 1] as d}
        <path
          d={d === 1 ? 'M218 87q13 19 0 37m9-46q20 25 0 55' : 'M22 87q-13 19 0 37m-9-46q-20 25 0 55'}
          stroke="var(--shine)"
          stroke-width="4"
          fill="none"
          stroke-linecap="round"
          class="wave"
        />
      {/each}
    {/if}
  </g>
  {#key burst}
    {#if burst}
      {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}
        <g transform={`translate(${i % 2 === 0 ? 53 : 187} ${84 + (i % 3) * 32})`}>
          <g
            class="particle"
            style={`--tx:${(i % 2 === 0 ? -1 : 1) * (32 + (i % 3) * 17)}px;--ty:${-64 - (i % 4) * 19}px;animation-delay:${(i % 5) * 55}ms`}
          >
            <use
              href={i % 3 === 0 ? '#heart' : '#glint'}
              fill={i % 3 === 0 ? '#ff8b9b' : '#ffedab'}
              transform={`scale(${0.62 + i * 0.036})`}
            />
          </g>
        </g>
      {/each}
    {/if}
  {/key}
</svg>

<style>
  .ghost {
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    filter: drop-shadow(0 7px 8px #2b11363b);
  }
  .float {
    animation: float 4.8s ease-in-out infinite;
  }
  .body,
  .eyes,
  .hand,
  .pad,
  .mouth,
  .sheet,
  .wave {
    transform-box: fill-box;
    transform-origin: center;
  }
  .body {
    transition: transform 0.35s ease;
  }
  .sheet {
    transform-origin: center 25%;
    animation: breathe 4.8s ease-in-out infinite;
  }
  .face {
    transition: transform 0.18s ease-out;
  }
  .eyes {
    animation: blink 6.7s infinite;
  }
  .hand {
    transform-origin: 94% 52%;
    animation: sway 4.8s ease-in-out infinite;
  }
  .right {
    animation-delay: -0.5s;
  }
  .pad {
    transition: transform 0.08s;
  }
  .beat,
  .wave,
  .zzz {
    animation: beat 1.2s ease-in-out infinite;
  }
  .zzz {
    animation: drift 2s infinite;
  }
  .wave {
    animation: pulse 1.1s infinite;
  }
  .particle {
    opacity: 0;
    animation: burst 1.16s cubic-bezier(0.17, 0.61, 0.41, 1) both;
  }
  [data-mood='happy'] .body,
  [data-mood='done'] .body {
    animation: hop 1s both;
  }
  [data-mood='happy'] .right,
  [data-mood='done'] .right {
    animation: wave 0.36s ease-in-out 4;
  }
  [data-mood='think'] .body {
    transform: rotate(8deg);
  }
  [data-mood='think'] .right {
    animation: none;
    transform: rotate(-25deg);
  }
  [data-mood='talk'] .mouth {
    animation: talk 0.21s ease-in-out infinite alternate;
  }
  [data-mood='listen'] .body {
    transform: rotate(-6deg);
  }
  [data-mood='sleep'] .body {
    transform: translateY(6px) rotate(9deg);
  }
  [data-mood='focus'] .float,
  [data-mood='sleep'] .float {
    animation-duration: 7.2s;
  }
  @keyframes float {
    0%,
    100% {
      transform: translateY(5px);
    }
    50% {
      transform: translateY(-5px);
    }
  }
  @keyframes breathe {
    0%,
    100% {
      transform: scaleY(0.986);
    }
    50% {
      transform: scaleY(1.015);
    }
  }
  @keyframes blink {
    0%,
    29%,
    33%,
    79%,
    83%,
    85%,
    89%,
    100% {
      transform: scaleY(1);
    }
    31%,
    81%,
    87% {
      transform: scaleY(0.06);
    }
  }
  @keyframes sway {
    0%,
    100% {
      transform: rotate(-13deg);
    }
    50% {
      transform: rotate(6deg);
    }
  }
  @keyframes hop {
    12% {
      transform: translateY(5px) scale(1.045, 0.93);
    }
    36% {
      transform: translateY(-15px) rotate(7deg) scale(0.98, 1.04);
    }
    60% {
      transform: rotate(-5deg);
    }
    83% {
      transform: translateY(-3px) rotate(2deg);
    }
  }
  @keyframes talk {
    to {
      transform: scaleY(0.25);
    }
  }
  @keyframes wave {
    50% {
      transform: rotate(44deg);
    }
  }
  @keyframes beat {
    45% {
      opacity: 0.45;
      transform: translateY(-6px);
    }
  }
  @keyframes pulse {
    50% {
      opacity: 0.47;
      transform: scaleY(0.7);
    }
  }
  @keyframes drift {
    from {
      opacity: 0;
    }
    36% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translate(12px, -12px);
    }
  }
  @keyframes burst {
    0% {
      opacity: 0;
      transform: scale(0.3);
    }
    15% {
      opacity: 1;
    }
    66% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(var(--tx), var(--ty)) rotate(18deg) scale(1.25);
    }
  }
</style>
