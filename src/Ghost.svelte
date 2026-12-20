<script lang="ts">
  let { x, y, happy, busy, quiet, talking }: {
    x: number; y: number; happy: boolean; busy: boolean; quiet: boolean; talking: boolean;
  } = $props();
</script>

<svg class={["ghost", {happy, quiet, talking}]} viewBox="0 0 200 191" aria-hidden="true">
  <defs>
    <radialGradient id="body" cx=".35" cy=".24" r=".79">
      <stop stop-color="#fff" /><stop offset=".44" stop-color="#fffaf4" />
      <stop offset=".73" stop-color="#f6e5fc" /><stop offset=".94" stop-color="#c5a1f2" />
      <stop offset="1" stop-color="#ffe2c8" />
    </radialGradient>
    <linearGradient id="band" x2="0" y2="1">
      <stop stop-color="#fff2b0"/><stop offset=".21" stop-color="#ffb951"/>
      <stop offset=".65" stop-color="#ff7638"/><stop offset="1" stop-color="#cc3b49"/>
    </linearGradient>
    <linearGradient id="hands" x1="0" x2=".3" y2="1">
      <stop stop-color="#fffbfb" /><stop offset=".62" stop-color="#ffeaf4"/><stop offset="1" stop-color="#d5aaef" />
    </linearGradient>
    <radialGradient id="blush">
      <stop stop-color="#ff9089" stop-opacity=".93"/><stop offset="1" stop-color="#ffaaa3" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g class="float">
    <g class="pose">
      <!-- The band sits behind the body. The two ear cushions sit in front. -->
      <path d="M37 92C23-9 177-9 163 92" fill="none" stroke="#ad4449" stroke-width="14" />
      <path d="M37 90C23-12 177-12 163 90" fill="none" stroke="url(#band)" stroke-width="12" />
      <path d="M39 88C39 11 158 8 161 88C162 119 165 136 174 148C180 158 167 167 155 161C146 157 143 149 135 158C123 173 116 176 104 165C97 158 94 159 88 165C73 180 65 168 56 159C50 153 48 158 41 162C28 170 17 158 25 147C34 133 38 116 39 88Z" fill="url(#body)" stroke="#ffedd9" stroke-width="1.7" />
      <path d="M58 62Q67 44 87 41" fill="none" stroke="white" opacity=".8" stroke-linecap="round" stroke-width="6" />
      <g transform={`translate(${x} ${y})`}>
        <ellipse cx="67" cy="106" rx="14" ry="9" fill="url(#blush)"/>
        <ellipse cx="133" cy="106" rx="14" ry="9" fill="url(#blush)"/>
        {#if happy || quiet}
          <path d={happy ? 'M70 94q7-13 14 0m32 0q7-13 14 0' : 'M70 91q7 8 14 0m32 0q7 8 14 0'} stroke="#362340" fill="none" stroke-width="4" stroke-linecap="round"/>
        {:else}
          <g class="eyes" fill="#362340">
            {#each [77, 123] as cx}
              <ellipse {cx} cy="91" rx="6.3" ry="9.5"/>
              <circle cx={cx-1.6} cy="87" r="2" fill="white"/>
            {/each}
          </g>
        {/if}
        {#if busy}
          <circle cx="100" cy="104" r="3.7" fill="#362340" />
        {:else if talking || happy}
          <g class="mouth">
            <path d="M91 102Q99 104 109 102C108 119 91 119 91 102" fill="#45233b"/>
            <path d="M93 111Q99 107 107 111Q100 120 93 111" fill="#f88588"/>
          </g>
        {:else}
          <path d="M93 102q7 9 14 0" stroke="#362340" fill="none" stroke-width="3.6" stroke-linecap="round"/>
        {/if}
      </g>
      {#each [1, -1] as dir}
        <g transform={dir === 1 ? '' : 'translate(200 0) scale(-1 1)'}>
          <path class="hand" d="M58 123C47 108 15 112 20 127C25 141 49 139 58 123Z" fill="url(#hands)"/>
          <g transform="rotate(5 37 89)">
            <rect x="28" y="65" width="21" height="46" rx="10" fill="#682f50"/>
            <rect x="20" y="67" width="21" height="41" rx="10" fill="url(#band)" stroke="#ffe0a2" stroke-width="1"/>
            <path d="M27 77v8" stroke="#ffde88" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
      {/each}
    </g>
  </g>
</svg>

<style>
  .ghost { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 6px 6px #44154338) }
  .float { animation: hover 4.1s ease-in-out infinite }
  .eyes, .hand, .pose, .mouth { transform-box: fill-box; transform-origin: center }
  .eyes { animation: blink 5.3s infinite }
  .hand { transform-origin: right center; animation: sway 4.1s ease-in-out infinite }
  .happy .pose { animation: bounce .68s ease both }
  .talking .mouth { animation: talk .26s ease-in-out infinite alternate }
  .quiet .float { animation-duration: 6s }
  @keyframes hover { 0%,100% { transform: translateY(3px) } 50% { transform: translateY(-5px) } }
  @keyframes blink { 0%,43%,47%,100% { transform: scaleY(1) } 45% { transform: scaleY(.04) } }
  @keyframes bounce { 30% { transform: translateY(-9px) rotate(9deg) } 65% { transform: rotate(-6deg) } }
  @keyframes sway { 0%,100% { transform: rotate(-13deg) } 50% { transform: rotate(9deg) } }
  @keyframes talk { to { transform: scaleY(.28) } }
</style>
