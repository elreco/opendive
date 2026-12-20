<script lang="ts">
  import { onMount } from 'svelte';
  import { invoke, isTauri } from '@tauri-apps/api/core';
  import { Mic, MicOff, Square, KeyRound, ScreenShare, Radio, Check, X } from '@lucide/svelte';
  import { clock, remaining } from './focus';
  import { liveLimit, liveSession, mediaSupport } from './live';
  import type { Translate } from './model';
  let {
    t,
    now,
    call = $bindable(),
    talking = $bindable(),
    showError,
  }: {
    t: Translate;
    now: number;
    call: ReturnType<typeof liveSession> | undefined;
    talking: boolean;
    showError: (err: unknown) => void;
  } = $props();
  const support = mediaSupport();
  let configured = $state<'none' | 'session' | 'environment'>('none');
  let edit = $state(false);
  let key = $state('');
  let share = $state(false);
  let muted = $state(false);
  let end = $state(0);
  let caption = $state('');
  let finished = $state(false);
  let timer: ReturnType<typeof setTimeout>;
  const native = isTauri();

  onMount(() => {
    if (native)
      invoke<typeof configured>('available')
        .then((value) => (configured = value))
        .catch(showError);
    return () => {
      clearTimeout(timer);
      call?.stop();
      key = '';
    };
  });
  async function configure(forget = false) {
    try {
      await invoke('configure', { key: forget ? '' : key.trim() });
      edit = false;
      configured = forget ? 'none' : 'session';
    } catch (error) {
      showError(error);
    } finally {
      key = '';
    }
  }
  function start() {
    if (!native || configured === 'none' || call || !support.voice) return;
    caption = '';
    finished = muted = false;
    const live = liveSession({
      offer: (sdp) => invoke<string>('answer_offer', { sdp }),
      started: () => {
        end = Date.now() + liveLimit * 1000;
      },
      unconfirmed: () => showError('unconfirmed'),
      caption: (text) => {
        caption = text.slice(-100);
        talking = true;
        clearTimeout(timer);
        timer = setTimeout(() => (talking = false), 595);
      },
      closed: (reason) => {
        end = 0;
        share = muted = talking = false;
        call = undefined;
        caption = '';
        if (reason === 'limit' || reason === '') finished = true;
        else showError(reason);
      },
    });
    call = live;
    void live.start(share);
  }
  $effect(() => {
    if (end && now >= end) call?.stop('limit');
  });
</script>

<div class="live-body inner scroll">
  {#if call}
    <div class="indicator active">
      {#if !end}<Radio size={15} />{t('Connexion…', 'Connecting…')}
      {:else if share}<ScreenShare size={15} />{t('Écran partagé', 'Sharing screen')}
      {:else if muted}<MicOff size={15} />{t('Micro coupé', 'Muted')}
      {:else}<Mic size={15} />{t('Micro actif', 'Mic on')}{/if}
      {#if end}
        · {clock(remaining(end, now))}{/if}
    </div>
    <p class="captions" aria-live="polite">
      {caption ||
        (end
          ? muted
            ? t('Micro coupé', 'Muted')
            : t('Je t’écoute…', 'I’m listening…')
          : t(
              'Vérifie les autorisations du micro et attends la connexion.',
              'Check microphone access and wait for the connection.',
            ))}
    </p>
    <div class="pair">
      <button
        class="soft"
        disabled={!end}
        onclick={() => {
          muted = !muted;
          call?.mute(muted);
        }}
      >
        {#if muted}<Mic size={17} />{t('Réactiver', 'Unmute')}{:else}<MicOff size={17} />{t(
            'Couper',
            'Mute',
          )}{/if}
      </button>
      <button class="primary" onclick={() => call?.stop()}>
        <Square size={15} fill="currentColor" />{t('Arrêter', 'Stop')}
      </button>
    </div>
  {:else}
    <h2>{finished ? t('Appel terminé', 'Call ended') : 'GPT-Live 1.2'}</h2>
    <p class="cost">{t('API OpenAI payante · 3 min max', 'Paid OpenAI API · 3 min limit')}</p>
    {#if !support.voice || !native}
      <p class="card info">
        {native
          ? t(
              'La voix en direct est indisponible sur ce système. Essaie les messages du chat.',
              'Live voice is unavailable on this system. Try chat messages.',
            )
          : t('Disponible dans l’application de bureau.', 'Available in the desktop app.')}
      </p>
    {:else if edit}
      <form
        class="composer key"
        onsubmit={(e) => {
          e.preventDefault();
          if (key.trim()) void configure();
        }}
      >
        <KeyRound size={18} /><input
          aria-label={t('Clé API', 'API key')}
          type="password"
          maxlength="512"
          placeholder="sk-…"
          autocomplete="off"
          spellcheck="false"
          bind:value={key}
        />
        <button
          type="button"
          class="icon"
          title={t('Annuler', 'Cancel')}
          onclick={() => {
            edit = false;
            key = '';
          }}
        >
          <X size={16} />
        </button>
        <button class="round" title={t('Valider', 'Confirm')} disabled={!key.trim()}>
          <Check size={18} />
        </button>
      </form>
      <p class="detail">
        {t(
          'La clé reste en mémoire jusqu’à la fermeture de Ghost. Aucun appel ne démarre ici.',
          'The key stays in memory until Ghost closes. This does not start a call.',
        )}
      </p>
    {:else if configured === 'none'}
      <p class="detail">
        {t(
          'Le direct nécessite une clé API distincte du compte ChatGPT. Pour envoyer un court message vocal via Codex, utilise le micro de l’accueil.',
          'Live requires an API key separate from ChatGPT. For short voice messages through Codex, use the home microphone.',
        )}
      </p>
      <button class="primary" onclick={() => (edit = true)}>
        <KeyRound size={17} />{t('Ajouter ma clé pour cette session', 'Use a key for this session')}
      </button>
    {:else}
      <p class="detail">
        {t(
          'OpenAI reçoit le micro et, si tu le choisis, l’écran. Veille payante à tarif réduit avant ta première phrase et après 10 s de silence.',
          'OpenAI receives your mic and optional screen. Lower paid standby rates apply before speech and after 10 s of silence.',
        )}
      </p>
      {#if support.screen}
        <button
          class="row switch"
          role="switch"
          aria-checked={share}
          onclick={() => (share = !share)}
        >
          <span class="with-icon">
            <ScreenShare size={17} />{t('Partager un écran', 'Share a screen')}
          </span><i></i>
        </button>
      {:else}<p class="detail">
          {t('Partage d’écran indisponible ici.', 'Screen sharing unavailable here.')}
        </p>{/if}
      <button class="primary" onclick={start}>
        <Radio size={18} />{t('Lancer l’appel payant', 'Start paid call')}
      </button>
      {#if configured === 'session'}<button class="link" onclick={() => configure(true)}>
          {t('Oublier la clé', 'Forget API key')}
        </button>{/if}
    {/if}
  {/if}
</div>
