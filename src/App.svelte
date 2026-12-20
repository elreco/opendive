<script lang="ts">
  import { onMount } from 'svelte';
  import { invoke, isTauri } from '@tauri-apps/api/core';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import Ghost from './Ghost.svelte';
  import Sky from './Sky.svelte';
  import Icon from './Icon.svelte';
  import { liveLimit, liveSession, mediaSupport } from './live';
  import { clock, remaining } from './focus';
  import logo from '../assets/icon.svg';

  const native = isTauri();
  const desktop = native ? getCurrentWindow() : undefined;
  const media = mediaSupport();
  let fr = $state(navigator.language.startsWith('fr'));
  const t = (a: string, b: string) => fr ? a : b;
  let mode = $state<'home' | 'chat' | 'voice' | 'focus'>('home');
  let compact = $state(false);
  let resizing = $state(false);
  let happy = $state(false);
  let speaking = $state(false);
  let x = $state(0), y = $state(0);
  let error = $state('');
  let message = $state('');
  let response = $state('');
  let busy = $state(false);
  let request = 0;
  let end = $state(0), now = $state(Date.now());
  let countdown = $derived(remaining(end, now));
  let duration = $state(25);
  let key = $state(false);
  let share = $state(false);
  let session = $state.raw<ReturnType<typeof liveSession>>();
  let liveEnd = $state(0);
  let caption = $state('');
  let interaction: ReturnType<typeof setTimeout>;
  let speech: ReturnType<typeof setTimeout>;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const errors = $derived<Record<string, string>>({
    codex: t('Installe Codex CLI, puis lance « codex login » avec ChatGPT.', 'Install Codex CLI, then run “codex login” with ChatGPT.'),
    login: t('Connecte Codex à ChatGPT avec « codex login ».', 'Sign in with ChatGPT using “codex login”.'),
    chat: t('Vérifie ta connexion et ta version de Codex, puis réessaie.', 'Check your connection and Codex version and try again.'),
    busy: t('Une réponse est déjà en cours.', 'Another reply is in progress.'),
    message: t('Écris entre 1 et 2 000 caractères.', 'Enter 1 to 2,000 characters.'),
    key: t('Définis OPENAI_API_KEY et relance Ghost pour activer la voix.', 'Set OPENAI_API_KEY and restart Ghost to enable voice.'),
    media: t('Accès au micro ou au partage indisponible. Vérifie les autorisations.', 'Media access failed. Check microphone and sharing permissions.'),
    codec: t('Cette vue web ne prend pas en charge la vidéo H.264 requise.', 'This webview lacks the required H.264 video support.'),
    connect: t('Connexion vocale interrompue. Le micro est coupé.', 'Voice disconnected. Microphone off.'),
    api: t('Vérifie ta clé, ton accès à GPT-Live et ta facturation.', 'Check your API key, GPT-Live access and billing.'),
    timeout: t('Délai dépassé. Réessaie dans un instant.', 'Timed out. Try again in a moment.'),
    window: t('Impossible de modifier la fenêtre.', 'The window could not be changed.'),
    preview: t('Cette action nécessite l’application de bureau.', 'This action requires the desktop app.'),
  });

  $effect(() => {
    document.documentElement.lang = fr ? 'fr' : 'en';
  });

  onMount(() => {
    if (native) invoke<boolean>('available').then(value => key = value).catch(() => key = false);
    const interval = setInterval(() => {
      if (!end && !liveEnd) return;
      now = Date.now();
      if (liveEnd && now >= liveEnd) session?.stop('limit');
      if (end && now >= end) {
        end = 0;
        pet();
      }
    }, 500);
    return () => {
      session?.stop();
      if (busy) void invoke('cancel').catch(() => {});
      clearInterval(interval);
      clearTimeout(speech);
      clearTimeout(interaction);
    };
  });

  function pet() {
    happy = true;
    clearTimeout(interaction);
    interaction = setTimeout(() => happy = false, 1500);
  }

  function look(e: PointerEvent) {
    if (reducedMotion.matches) return;
    x = Math.max(-5, Math.min(5, (e.clientX - innerWidth / 2) / 23));
    y = Math.max(-3, Math.min(4, (e.clientY - (compact ? 65 : 130)) / 28));
  }


  async function toggle() {
    if (resizing) return;
    session?.stop();
    resizing = true;
    try {
      if (native) await invoke('set_compact', { compact: !compact });
      compact = !compact;
    } catch { error = 'window'; }
    finally { resizing = false; }
  }

  async function windowAction(action: 'close' | 'minimize') {
    session?.stop();
    if (!desktop) { error = 'preview'; return; }
    await desktop[action]().catch(() => error = 'window');
  }

  function back() {
    session?.stop();
    if (busy) {
      request++;
      busy = false;
      void invoke('cancel').catch(() => {});
    }
    error = '';
    share = false;
    response = '';
    mode = 'home';
  }

  function keydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.isComposing) return;
    if (compact || mode === 'home') void toggle();
    else if (session) session.stop();
    else back();
  }

  async function send(event: SubmitEvent) {
    event.preventDefault();
    if (!message.trim() || busy) return;
    mode = 'chat';
    error = response = '';
    if (!native) { error = 'preview'; return; }
    const current = ++request;
    busy = true;
    try {
      const result = await invoke<string>('ask', { message: message.trim() });
      if (current === request) {
        response = result;
        message = '';
        pet();
      }
    } catch (reason) {
      if (current === request) error = String(reason);
    } finally {
      if (current === request) busy = false;
    }
  }

  function voice() {
    if (session || !key || !media.voice) return;
    error = caption = '';
    const live = liveSession({
      offer: sdp => invoke<string>('answer_offer', { sdp }),
      started: () => {
        now = Date.now();
        liveEnd = now + liveLimit * 1000;
      },
      caption: text => {
        caption = text;
        speaking = true;
        clearTimeout(speech);
        speech = setTimeout(() => speaking = false, 480);
      },
      closed: reason => {
        session = undefined;
        liveEnd = 0;
        speaking = share = false;
        caption = '';
        error = reason;
      },
    });
    session = live;
    void live.start(share);
  }

  function focus() {
    now = Date.now();
    end = now + duration * 60_000;
  }
</script>

<svelte:window onpointermove={look} onkeydown={keydown} onpagehide={() => session?.stop()} />
<svelte:document onvisibilitychange={() => { if (document.hidden) session?.stop(); }} />

{#snippet avatar()}
  <Ghost {x} {y} {happy} {busy} quiet={!!end && !session} talking={speaking}/>
{/snippet}

{#snippet notice()}
  {#if error === 'limit'}
    <p role="status">{t('Session terminée après 3 minutes.', 'Session ended after 3 minutes.')}</p>
  {:else if error}
    <p role="alert">{errors[error] || errors.chat}</p>
  {/if}
{/snippet}

{#if compact}
  <main class="compact">
    <button class="pet" onclick={toggle} aria-label={t('Ouvrir Ghost', 'Open Ghost')}>{@render avatar()}</button>
    <div role="group" aria-label={t('Déplacer', 'Move')} class="handle" data-tauri-drag-region>
      <Icon name="grip" size={14} />
      {end ? clock(countdown) : busy ? '•••' : 'Ghost'}
    </div>
  </main>
{:else}
  <main class="panel">
    <div class="scene">
      <Sky/>
      <header data-tauri-drag-region>
        <strong><img alt="" src={logo} width="23" height="23"/>OpenDive</strong>
        <button class="lang" onclick={() => fr = !fr} title={t('Switch to English', 'Passer en français')}>{fr ? 'FR' : 'EN'}</button>
        <button onclick={toggle} title={t('Mini-fantôme', 'Mini Ghost')}><Icon name="mini" size={17}/></button>
        <button onclick={() => windowAction('minimize')} title={t('Réduire', 'Minimize')}><Icon name="minimize"/></button>
        <button onclick={() => windowAction('close')} title={t('Fermer', 'Close')}><Icon name="close"/></button>
      </header>
      <button class="pet" onclick={pet} aria-label={t('Saluer Ghost', 'Say hi to Ghost')}>{@render avatar()}</button>
      {#if session}
        <div class="badge live"><span></span>{share ? t('Micro + écran','Mic + screen') : t('Micro actif', 'Mic on')}</div>
      {:else if end && mode !== 'focus'}
        <button class="badge" onclick={() => { back(); mode = 'focus'; }}><Icon name="focus" size={14}/>{clock(countdown)}</button>
      {/if}
    </div>

    <section>
      {#if mode !== 'home'}
        <button class="back" onclick={back} title={busy ? t('Annuler','Cancel') : t('Accueil', 'Home')}><Icon name="back"/></button>
      {/if}
      {#if mode === 'home'}
        <h1>{happy ? t('Coucou toi', 'Hey there') : t('Salut, moi c’est Ghost', 'Hi, I’m Ghost')}<span>{happy ? '!' : '.'}</span></h1>
        {#if error}
          {@render notice()}
        {:else}
          <p>{t('On fait quoi ensemble ?', 'What shall we do together?')}</p>
        {/if}
        <div class="actions">
          <button onclick={() => { error = ''; mode = 'focus'; }}>
            <Icon name="focus" size={20}/>{end ? clock(countdown) : 'Focus'}
          </button>
          <button onclick={() => { error = ''; mode = 'voice'; }}>
            <Icon name="mic" size={20}/>{t('Parler', 'Talk')}
          </button>
        </div>
      {:else if mode === 'chat'}
        <h2>{t('Question à Ghost', 'Ask Ghost')}</h2>
        <div class="response" aria-live="polite">
          {#if busy}
            <p>{t('Je réfléchis…','Thinking…')}</p>
            <button class="link" onclick={back}>{t('Annuler', 'Cancel')}</button>
          {:else if error}
            {@render notice()}
          {:else}
            <p class="reply">{response}</p>
          {/if}
        </div>
      {:else if mode === 'focus'}
        <h2>Focus</h2>
        {@render notice()}
        {#if end}
          <div class="time">{clock(countdown)}</div>
          <progress value={countdown} max={duration * 60} aria-label="Focus"></progress>
          <button class="primary" onclick={() => end = 0}><Icon name="stop" size={16}/>{t('Terminer', 'End focus')}</button>
        {:else}
          <p>{t('Un peu de temps pour toi.','Make a little time for yourself.')}</p>
          <div class="actions options">
            {#each [5, 15, 25] as minutes}
              <button aria-pressed={duration === minutes} onclick={() => duration = minutes}>{minutes} min</button>
            {/each}
          </div>
          <button class="primary" onclick={focus}><Icon name="focus"/>{t('Démarrer', 'Start focus')}</button>
        {/if}
        <small>{t('Sur cet appareil · Sans connexion', 'On device · Works offline')}</small>
      {:else}
        <h2>{session ? t('En conversation', 'Talking') : t('Voix en direct', 'Live voice')}</h2>
        {#if session}
          <p class="caption" aria-live="polite">{caption || (liveEnd ? t('Je t’écoute…', 'I’m listening…') : t('Connexion…', 'Connecting…'))}</p>
          <button class="primary" onclick={() => session?.stop()}><Icon name="stop" size={16}/>{t('Arrêter', 'Stop')} {liveEnd ? clock(remaining(liveEnd,now)) : ''}</button>
        {:else}
          <p>{t('GPT-Live 1.2 · API payante · 3 min max', 'GPT-Live 1.2 · Paid API · 3 min limit')}</p>
          {#if error}
            {@render notice()}
          {/if}
          {#if !native || !key || !media.voice}
            <div class="hint">{!native ? errors.preview : !key ? errors.key : errors.media}</div>
            <button class="primary" onclick={back}>{t('Retour', 'Back')}</button>
          {:else}
            {#if media.screen}
              <label><input type="checkbox" bind:checked={share}/>{t('Partager aussi un écran','Also share a screen')}</label>
            {/if}
            <button class="primary" onclick={voice}><Icon name={share ? 'screen' : 'mic'}/>{t('Démarrer la session', 'Start session')}</button>
          {/if}
        {/if}
        <small>{t('Micro et écran choisi envoyés à OpenAI', 'Mic and selected screen sent to OpenAI')}</small>
      {/if}
      {#if mode === 'home' || mode === 'chat'}
        <form onsubmit={send}>
          <input type="text" aria-label={t('Poser une question', 'Ask a question')} bind:value={message} maxlength="2000" autocomplete="off" disabled={busy} placeholder={t('Pose-moi une question…', 'Ask me a question…')}/>
          <button class="send" disabled={busy || !message.trim()} title={t('Envoyer', 'Send')}><Icon name="send" size={20}/></button>
        </form>
        <small>{t('Texte via Codex · Compte ChatGPT', 'Text via Codex · ChatGPT account')}</small>
      {/if}
    </section>
  </main>
{/if}
