<script lang="ts">
  import { Play, Pause, Square, Coffee, Minus, Plus, Check, Timer } from '@lucide/svelte';
  import { clock, seconds, togglePause } from './focus';
  import type { Timer as Session, Translate } from './model';
  let {
    t,
    timer = $bindable(),
    minutes = $bindable(),
    now,
    sessions,
    done,
    start,
    reset,
  }: {
    t: Translate;
    timer: Session | null;
    minutes: number;
    now: number;
    sessions: number;
    done: string;
    start: (minutes: number, rest?: boolean) => void;
    reset: () => void;
  } = $props();
  let custom = $state(false);
  let stop = $state(false);
  const left = $derived(timer ? seconds(timer, now) : 0);
</script>

<div class="focus inner">
  {#if timer}
    <p class="one-line">
      {timer.name ||
        (timer.rest ? t('Petite pause', 'Short break') : t('Temps de concentration', 'Focus time'))}
    </p>
    <div class="time">{clock(left)}</div>
    <div class="rail"><span style:width={(1 - left / timer.total) * 100 + '%'}></span></div>
    <div class="pair">
      {#if stop}
        <button class="soft" onclick={() => (stop = false)}>{t('Garder', 'Keep')}</button>
        <button
          class="soft danger"
          onclick={() => {
            stop = false;
            reset();
          }}
        >
          {t('Arrêter le chrono', 'End timer')}
        </button>
      {:else}
        <button class="soft" onclick={() => (stop = true)}>
          <Square size={15} />{t('Terminer', 'End')}
        </button>
        <button
          class="primary"
          onclick={() => {
            if (timer && left) timer = togglePause(timer);
          }}
        >
          {#if timer.due}<Pause size={17} />Pause{:else}<Play size={17} />{t('Reprendre', 'Resume')}{/if}
        </button>
      {/if}
    </div>
    <p class="detail">
      {timer.due
        ? t('Le chrono reste visible en mode mini.', 'Keep the clock in view with mini mode.')
        : t('En pause', 'Paused')}
    </p>
  {:else if done}
    <h2>{done === 'rest' ? t('On reprend ?', 'Ready to go?') : t('Beau travail !', 'Nicely done!')}</h2>
    <p>{t('Sessions terminées aujourd’hui', 'Focus sessions today')} · {sessions}</p>
    <button
      class="primary"
      onclick={() => {
        stop = false;
        start(minutes);
      }}
    >
      <Timer size={18} />{t('Repartir pour', 'New focus ·')}
      {minutes} min
    </button>
    {#if done !== 'rest'}<button
        class="soft"
        onclick={() => {
          stop = false;
          start(5, true);
        }}
      >
        <Coffee size={18} />{t('Pause de 5 min', '5 min break')}
      </button>{/if}
    <button class="link" onclick={reset}>{t('Changer la durée', 'Change duration')}</button>
  {:else}
    <h2>{t('On se concentre ?', 'Ready to focus?')}</h2>
    <p>
      {sessions
        ? t('Sessions terminées aujourd’hui', 'Focus sessions today') + ' · ' + sessions
        : t('Une seule tâche, à ton rythme.', 'One thing at a time, at your pace.')}
    </p>
    {#if custom}
      <div class="number">
        <button class="icon" title="-1 min" disabled={minutes <= 1} onclick={() => minutes--}>
          <Minus size={19} />
        </button>
        <label>
          <input
            type="number"
            aria-label="Minutes"
            min="1"
            max="120"
            bind:value={minutes}
            onblur={() => (minutes = Math.min(120, Math.max(1, Math.round(minutes) || 25)))}
          /> min
        </label>
        <button class="icon" title="+1 min" disabled={minutes >= 120} onclick={() => minutes++}>
          <Plus size={19} />
        </button>
      </div>
    {:else}
      <div class="seg">
        {#each [5, 15, 25, 50] as m}<button aria-pressed={m === minutes} onclick={() => (minutes = m)}>
            {m} min
          </button>{/each}
      </div>
    {/if}
    <button class="primary" disabled={!(minutes >= 1 && minutes <= 120)} onclick={() => start(minutes)}>
      <Play size={17} fill="currentColor" />{t('Démarrer', 'Start')} · {minutes || 0} min
    </button>
    <button class="link" onclick={() => (custom = !custom)}>
      {#if custom}<Check size={16} />{t('Valider', 'Done')}{:else}{t(
          'Durée personnalisée',
          'Custom duration',
        )}{/if}
    </button>
  {/if}
</div>
