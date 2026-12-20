<script lang="ts">
  const paths = {
    minimize: 'M5 12h14',
    close: 'M6 6l12 12M18 6 6 18',
    mini: 'M4 10V6q0-2 2-2h12q2 0 2 2v12q0 2-2 2h-4M3 15q0-2 2-2h4q2 0 2 2v4q0 2-2 2H5q-2 0-2-2Z',
    grip: 'M9 5h.2M15 5h.2M9 12h.2M15 12h.2M9 19h.2M15 19h.2',
    focus: 'M3.5 13.5a8.5 8.5 0 1 1 17 0 8.5 8.5 0 1 1-17 0ZM12 13.5l3-4M10 2h4m-2 0v3M18.5 7l1.5-1.5',
    mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
    send: 'M12 20V4m-7 7 7-7 7 7',
    back: 'M20 12H4m7-7-7 7 7 7',
    stop: 'M7 5h10q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V7q0-2 2-2Z',
    arrow: 'm9 6 6 6-6 6',
    screen: 'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4M8 21h8',
    ear: 'M3 14v-2a9 9 0 1 1 18 0v2M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2Z',
  };
  let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'stop' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width={name === 'grip' ? 3 : 1.8} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={paths[name]} />
</svg>
