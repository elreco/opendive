<script lang="ts">
  import { tick, onMount } from 'svelte';
  import { Channel, invoke, isTauri } from '@tauri-apps/api/core';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import {
    Settings2,
    PictureInPicture2,
    Minus,
    X,
    Timer,
    ListChecks,
    AudioLines,
    ChevronLeft,
    ArrowUp,
    Mic,
    Plus,
    Check,
    Square,
    ImagePlus,
    Trash2,
    Copy,
    Volume2,
    VolumeX,
    LoaderCircle,
    GripVertical,
    MessageCircle,
    SlidersHorizontal,
    ArrowRight,
    Monitor,
    FileText,
    Download,
    Images,
    Keyboard,
    Pin,
    PinOff,
    Headphones,
    Pause,
    ShieldCheck,
    CheckCheck,
    Command,
  } from '@lucide/svelte';
  import Sky from './Sky.svelte';
  import Ghost from './Ghost.svelte';
  import Tasks from './Tasks.svelte';
  import Focus from './Focus.svelte';
  import Live from './Live.svelte';
  import Settings from './Settings.svelte';
  import {
    type Page,
    type Mood,
    type Turn,
    type Folder,
    type LocalData,
    keyName,
    loadData,
    serialize,
    dayOf,
    blank,
    todayScene,
    recognize,
    recent,
    taskLimit,
    historyLimit,
  } from './model';
  import { begin, clock, seconds } from './focus';
  import { type liveSession } from './live';
  import { microphone, picture, enableChime, chime, voiceFor } from './media';
  import { describe } from './errors';
  import logo from '../assets/icon.svg';

  const native = isTauri();
  const desktop = native ? getCurrentWindow() : undefined;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemFR = navigator.language.startsWith('fr');
  let writable = true;
  function restore() {
    try {
      return loadData(localStorage.getItem(keyName), systemFR);
    } catch {
      writable = false;
      return blank(systemFR);
    }
  }
  let data = $state<LocalData>(restore());
  const t = (fr: string, en: string) => (data.prefs.fr ? fr : en);

  let page = $state<Page>('home'),
    previous = $state<Page>('home');
  let compact = $state(false),
    sizing = $state(false),
    minimized = $state(false);
  let now = $state(Date.now()),
    idleAt = $state(Date.now());
  let reduced = $state(motion.matches);
  let x = $state(0),
    y = $state(0),
    happy = $state(false),
    burst = $state(0);
  let done = $state(''),
    hint = $state(''),
    warn = $state(false);
  let celebrating: ReturnType<typeof setTimeout>, toastTimer: ReturnType<typeof setTimeout>;
  let installed = $state(false),
    signing = $state(false),
    signed = $state(false);
  let call = $state.raw<ReturnType<typeof liveSession>>();
  let talking = $state(false),
    reading = $state<number | null>(null);
  let message = $state(''),
    image = $state(''),
    audio = $state(''),
    audioLen = $state(0);
  let recording = $state.raw<ReturnType<typeof microphone>>();
  let elapsed = $state(-1),
    meter = $state(0),
    upload = 0;
  let busy = $state(false),
    question = $state(''),
    partial = $state(''),
    job = 0,
    failed = $state('');
  let field: HTMLInputElement | undefined = $state(),
    picker: HTMLInputElement;
  let historyView: HTMLDivElement | undefined = $state();
  let confirmClear = $state(false);
  let copied = $state<number | null>(null);
  let copyTimer: ReturnType<typeof setTimeout>;

  const scene = $derived(todayScene(data.prefs.scene, new Date(now)));
  const still = $derived(reduced || !data.prefs.motion);
  const count = $derived(data.tasks.filter((m) => !m.done).length);
  const remaining = $derived(data.timer ? seconds(data.timer, now) : 0);
  const mood = $derived<Mood>(
    happy
      ? 'happy'
      : talking || reading !== null
        ? 'talk'
        : call || recording
          ? 'listen'
          : busy || signing
            ? 'think'
            : done && page === 'focus'
              ? 'done'
              : data.timer?.due
                ? 'focus'
                : now - idleAt > 90000
                  ? 'sleep'
                  : 'idle',
  );
  const action = $derived(!audio && !image ? recognize(message) : null);
  const content = $derived(!!(message.trim() || audio || image));
  const folderNames = $derived({
    desktop: t('Bureau', 'Desktop'),
    downloads: t('Téléchargements', 'Downloads'),
    documents: 'Documents',
    pictures: t('Images', 'Pictures'),
  });
  const titles = $derived({
    home: 'OpenDive',
    settings: t('Réglages', 'Settings'),
    focus: 'Focus',
    tasks: t('Tâches', 'Tasks'),
    live: t('Voix en direct', 'Live voice'),
    chat: t('Conversation', 'Conversation'),
    tools: t('Raccourcis', 'Shortcuts'),
  });
  const greeting = $derived.by(() => {
    if (happy) return t('Un câlin virtuel !', 'A virtual hug!');
    if (mood === 'sleep') return t('Petite sieste…', 'Taking a nap…');
    if (done)
      return done === 'rest' ? t('Pause terminée !', 'Break over!') : t('Bien joué !', 'Well done!');
    if (data.timer)
      return data.timer.due
        ? t('Je veille sur le temps', 'I’ll keep time')
        : t('On souffle un peu', 'Taking a breather');
    if (data.prefs.nick.trim()) {
      const hour = new Date(now).getHours();
      const hi = hour < 6 || hour >= 18 ? t('Bonsoir', 'Hi') : t('Bonjour', 'Hello');
      return hi + ', ' + data.prefs.nick.trim() + t(' !', '!');
    }
    return t('Salut, moi c’est Ghost', 'Hi, I’m Ghost');
  });

  $effect(() => {
    document.documentElement.lang = data.prefs.fr ? 'fr' : 'en';
    const raw = serialize(data);
    if (writable) {
      try {
        localStorage.setItem(keyName, raw);
      } catch {
        writable = false;
        notice('storage');
      }
    }
  });

  function toast(text: string, error = false) {
    clearTimeout(toastTimer);
    warn = error;
    hint = text;
    toastTimer = setTimeout(() => (hint = ''), error ? 6500 : 2400);
  }
  function notice(reason: unknown) {
    if (reason !== 'cancelled') toast(describe(reason, t), true);
  }
  function celebrate() {
    clearTimeout(celebrating);
    happy = true;
    burst++;
    celebrating = setTimeout(() => (happy = false), 1650);
  }
  function wake() {
    if (Date.now() - idleAt > 750) idleAt = Date.now();
  }
  let grab: { x: number; y: number } | null = null;
  let draggedAt = -Infinity;
  function drag(e: PointerEvent) {
    if (desktop && e.button === 0) grab = { x: e.clientX, y: e.clientY };
  }
  function release() {
    grab = null;
  }
  function tap() {
    if (performance.now() - draggedAt < 220) return;
    if (compact) void toggle();
    else celebrate();
  }
  function look(e: PointerEvent) {
    if (grab && e.buttons === 1 && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 5) {
      grab = null;
      draggedAt = performance.now();
      desktop
        ?.startDragging()
        .then(() => (draggedAt = performance.now()))
        .catch(() => notice('window'));
      return;
    }
    wake();
    if (still) return;
    const w = innerWidth;
    x = Math.max(-6, Math.min(6, (e.clientX - w / 2) / (compact ? 12 : 25)));
    y = Math.max(-4, Math.min(4, (e.clientY - (compact ? 70 : 154)) / 24));
  }
  function onTick() {
    now = Date.now();
    const day = dayOf(new Date(now));
    if (data.day !== day) {
      data.sessions = 0;
      data.day = day;
    }
    if (data.timer?.due && now >= data.timer.due) {
      const rest = data.timer.rest;
      data.timer = null;
      done = rest ? 'rest' : 'focus';
      if (!rest) data.sessions++;
      celebrate();
      if (data.prefs.chime && !call && !recording) chime();
      if (page !== 'focus')
        toast(rest ? t('Pause terminée', 'Break over') : t('Focus terminé !', 'Focus complete!'));
    }
  }
  onMount(() => {
    const update = () => (reduced = motion.matches);
    motion.addEventListener('change', update);
    if (native) {
      void invoke<boolean>('installed')
        .then((value) => (installed = value))
        .catch(() => {});
      if (!data.prefs.pin)
        desktop?.setAlwaysOnTop(false).catch(() => {
          data.prefs.pin = true;
        });
    }
    if (!writable) notice('storage');
    onTick();
    const interval = setInterval(onTick, 500);
    let checking = false;
    const poll = setInterval(async () => {
      if (!desktop || checking || (!call && !recording && reading === null && !minimized)) return;
      checking = true;
      try {
        minimized = await desktop.isMinimized();
        if (minimized) stopMedia();
      } catch {
        stopMedia();
      } finally {
        checking = false;
      }
    }, 550);
    return () => {
      motion.removeEventListener('change', update);
      clearInterval(interval);
      clearInterval(poll);
      stopMedia();
      cancel();
      clearTimeout(toastTimer);
      clearTimeout(celebrating);
      clearTimeout(copyTimer);
    };
  });

  function stopReading() {
    if (reading !== null) window.speechSynthesis?.cancel();
    reading = null;
  }
  function stopMedia() {
    recording?.stop();
    call?.stop();
    stopReading();
  }
  function navigate(target: Page) {
    if (page === target) return;
    if (target === 'settings' && native)
      void invoke<boolean>('installed')
        .then((v) => (installed = v))
        .catch(() => {});
    stopMedia();
    if (signing) cancel();
    if (target === 'settings' || target === 'tools') previous = page === 'chat' ? 'chat' : 'home';
    page = target;
    hint = '';
    confirmClear = false;
    wake();
    if (page === 'chat') scrollEnd();
  }
  function back() {
    navigate(page === 'settings' || page === 'tools' ? previous : 'home');
  }
  async function toggle() {
    if (sizing) return;
    sizing = true;
    stopMedia();
    wake();
    x = y = 0;
    try {
      if (native) await invoke('set_compact', { compact: !compact });
      compact = !compact;
      if (!compact && page === 'chat') scrollEnd();
    } catch {
      notice('window');
    } finally {
      sizing = false;
    }
  }
  async function pin() {
    const next = !data.prefs.pin;
    try {
      if (desktop) await desktop.setAlwaysOnTop(next);
      data.prefs.pin = next;
    } catch {
      notice('window');
    }
  }
  async function windowAction(action: 'minimize' | 'close') {
    stopMedia();
    if (!desktop) {
      notice('preview');
      return;
    }
    if (action === 'close') cancel();
    await desktop[action]().catch(() => notice('window'));
  }
  function keydown(e: KeyboardEvent) {
    wake();
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (recording || call || reading !== null) {
        stopMedia();
        return;
      }
      if (compact) {
        void toggle();
        return;
      }
      if (signing || busy) {
        cancel();
        return;
      }
      if (page === 'home') void toggle();
      else back();
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (compact) {
        void toggle();
        return;
      }
      navigate('chat');
      void tick().then(() => field?.focus());
    }
  }
  function start(minutes: number, rest = false, name = '') {
    if (data.timer) {
      notice('active');
      return;
    }
    if (data.prefs.chime) enableChime();
    now = Date.now();
    done = '';
    data.timer = begin(minutes, rest, name, now);
    navigate('focus');
  }
  function forget() {
    cancel();
    stopMedia();
    job++;
    upload++;
    data.history = [];
    partial = question = message = failed = image = audio = '';
    confirmClear = false;
    toast(t('Conversation effacée', 'Conversation cleared'));
  }
  async function destination(folder: Folder | 'codex') {
    if (!native) {
      notice('preview');
      return;
    }
    try {
      await invoke('open_destination', { destination: folder });
    } catch {
      notice('folder');
    }
  }
  async function connect() {
    if (signing) {
      cancel();
      return;
    }
    if (!native) {
      notice('preview');
      return;
    }
    if (!installed) {
      await destination('codex');
      return;
    }
    if (busy) {
      notice('busy');
      return;
    }
    const current = ++job;
    signing = true;
    try {
      await invoke('connect');
      if (current === job) {
        signed = true;
        toast(t('Connexion terminée', 'Signed in'));
      }
    } catch (error) {
      if (current === job) notice(error);
    } finally {
      if (current === job) signing = false;
    }
  }
  function cancel() {
    if (busy || signing) {
      job++;
      busy = signing = false;
      partial = question = '';
      if (native) void invoke('cancel').catch(() => {});
    }
  }
  async function attach(file?: File) {
    if (!file || busy || recording) return;
    const current = ++upload;
    try {
      const dataUrl = await picture(file);
      if (upload === current) {
        image = dataUrl;
        navigate('chat');
      }
    } catch {
      notice('attachment');
    }
  }
  function paste(event: ClipboardEvent) {
    if (!compact && (page === 'chat' || page === 'home') && !busy) {
      const file = event.clipboardData?.files[0];
      if (file) {
        event.preventDefault();
        void attach(file);
      }
    }
  }
  function record() {
    if (busy || recording) return;
    if (!native) {
      notice('preview');
      return;
    }
    if (!installed) {
      navigate('settings');
      notice('codex');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      notice('media');
      return;
    }
    navigate('chat');
    stopReading();
    elapsed = -1;
    meter = 0;
    recording = microphone(
      (clip, duration) => {
        audio = clip;
        audioLen = duration;
      },
      (s, value) => {
        elapsed = s;
        meter = value;
      },
      (reason) => {
        recording = undefined;
        meter = 0;
        if (reason) notice(reason);
      },
    );
    void recording.start();
  }
  function read(text: string, index: number, auto = false) {
    const same = reading === index;
    stopReading();
    if (same || call || recording) return;
    const voice = voiceFor(data.prefs.fr);
    if (!voice) {
      if (!auto) notice('localVoice');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    reading = index;
    utterance.onend = utterance.onerror = () => {
      if (reading === index) reading = null;
    };
    window.speechSynthesis.speak(utterance);
  }
  async function copy(text: string, id: number) {
    try {
      await navigator.clipboard.writeText(text);
      copied = id;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (copied = null), 1500);
    } catch {
      notice('copy');
    }
  }
  function scrollEnd() {
    void tick().then(() => {
      if (historyView) historyView.scrollTop = historyView.scrollHeight;
    });
  }
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!content || recording || busy || signing) return;
    if (action) {
      if (action.type === 'start') {
        if (data.timer) {
          notice('active');
          return;
        }
        start(action.minutes);
      } else if (action.type === 'task') {
        if (data.tasks.length >= taskLimit) {
          notice('limit');
          return;
        }
        data.tasks.unshift({ id: Date.now(), text: action.text, done: false });
        navigate('tasks');
      } else if (action.type === 'open') {
        void destination(action.folder);
      } else navigate('tools');
      message = '';
      return;
    }
    navigate('chat');
    if (!native) {
      failed = 'preview';
      return;
    }
    if (!installed) {
      failed = 'codex';
      return;
    }
    void ask();
  }

  async function ask() {
    stopReading();
    upload++;
    const current = ++job;
    busy = true;
    failed = partial = '';
    const user = message.trim();
    const turn: Turn = { user, reply: '', voice: !!audio, image: !!image };
    question =
      user || (audio ? t('Message vocal', 'Voice message') : t('Image jointe', 'Attached image'));
    const stream = new Channel<string>();
    stream.onmessage = (chunk) => {
      if (current !== job || !busy) return;
      const follow =
        !historyView || historyView.scrollHeight - historyView.scrollTop - historyView.clientHeight < 64;
      partial += chunk;
      if (follow) scrollEnd();
    };
    scrollEnd();
    try {
      const response = await invoke<string>('ask', {
        question: {
          text: user,
          context: recent(data.history),
          tone: data.prefs.tone,
          image: image || null,
          audio: audio || null,
        },
        stream,
      });
      if (current !== job) return;
      signed = true;
      turn.reply = response;
      data.history = [...data.history, turn].slice(-historyLimit);
      message = image = audio = '';
      if (data.prefs.read && turn.voice && !compact && page === 'chat' && !document.hidden)
        read(response, data.history.length - 1, true);
      if (page !== 'chat' || compact) toast(t('Réponse reçue', 'Reply ready'));
    } catch (reason) {
      if (current === job) {
        failed = String(reason);
        if (failed === 'login') signed = false;
        if (page !== 'chat') notice(reason);
      }
    } finally {
      if (current === job) {
        busy = false;
        partial = question = '';
        if (page === 'chat') scrollEnd();
      }
    }
  }
</script>

<svelte:window
  onpointermove={look}
  onpointerup={release}
  onpointercancel={release}
  onkeydown={keydown}
  onpagehide={stopMedia}
  onpaste={paste}
  onfocus={() => {
    minimized = false;
    onTick();
  }}
/>
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) stopMedia();
    else onTick();
  }}
/>

{#snippet pet()}
  <button
    class="pet"
    onpointerdown={drag}
    onclick={tap}
    aria-label={compact ? t('Ouvrir Ghost', 'Open Ghost') : t('Saluer Ghost', 'Say hi to Ghost')}
  >
    <Ghost {mood} {x} {y} {burst} {meter} />
  </button>
{/snippet}

{#snippet controls()}
  <button class="icon" onclick={toggle} title={t('Mode mini', 'Mini mode')}>
    <PictureInPicture2 size={17} />
  </button>
  <button class="icon" onclick={() => windowAction('minimize')} title={t('Réduire', 'Minimize')}>
    <Minus size={18} />
  </button>
  <button class="icon close" onclick={() => windowAction('close')} title={t('Fermer', 'Close')}>
    <X size={17} />
  </button>
{/snippet}

{#snippet hero()}
  <div class="scene">
    <Sky {scene} x={still ? 0 : x} y={still ? 0 : y} />
    <div class="shade"></div>
    {@render pet()}
    {#if page === 'home' && (data.timer || done)}
      <button class="badge" onclick={() => navigate('focus')}>
        {#if data.timer}{#if data.timer.due}<Timer size={15} />{:else}<Pause size={14} />{/if}{clock(
            remaining,
          )}
        {:else}<Check size={15} />{t('Terminé', 'Complete')}{/if}
      </button>
    {/if}
  </div>
{/snippet}

{#snippet compose()}
  <div class="input-area">
    {#if recording}
      <div class="composer capture">
        <button class="icon" title={t('Annuler', 'Cancel')} onclick={() => recording?.stop()}>
          <X size={20} />
        </button>
        <span class="dot"></span>
        <span class="duration">{elapsed < 0 ? t('Micro…', 'Mic…') : clock(elapsed)}</span>
        <div class="waveform" aria-hidden="true">
          {#each Array(20) as _, i}<i style:height={3 + (Math.sin(i * 81) + 1.4) * 12 * meter + 'px'}
            ></i>{/each}
        </div>
        <button
          class="round"
          disabled={elapsed < 0}
          title={t('Terminer le message', 'Finish recording')}
          onclick={() => recording?.stop(true)}
        >
          <Square size={15} fill="currentColor" />
        </button>
      </div>
    {:else}
      {#if (image || audio) && !busy}
        <div class="attachments">
          {#if image}<img src={image} alt={t('Image jointe', 'Attached image')} /><button
              class="icon"
              title={t('Retirer l’image', 'Remove image')}
              onclick={() => (image = '')}
            >
              <X size={14} />
            </button>{/if}
          {#if audio}<audio controls src={audio} aria-label={t('Message vocal', 'Voice message')}
            ></audio><small>{audioLen}s</small><button
              class="icon"
              title={t('Retirer le son', 'Remove audio')}
              onclick={() => (audio = '')}
            >
              <X size={14} />
            </button>{/if}
        </div>
      {/if}
      <form class="composer" onsubmit={submit}>
        <button
          type="button"
          class="icon"
          disabled={busy}
          title={t('Image et raccourcis', 'Image and shortcuts')}
          onclick={() => navigate('tools')}
        >
          <Plus size={20} />
        </button>
        <input
          bind:this={field}
          bind:value={message}
          type="text"
          autocomplete="off"
          disabled={busy}
          maxlength="2000"
          aria-label={t('Message à Ghost', 'Message Ghost')}
          placeholder={t('Écris à Ghost…', 'Message Ghost…')}
          oninput={() => (failed = '')}
        />
        {#if busy}
          <button type="button" class="round" title={t('Annuler', 'Cancel')} onclick={cancel}>
            <Square size={14} fill="currentColor" />
          </button>
        {:else if content}
          <button
            type="submit"
            class="round"
            title={action ? t('Exécuter ici', 'Run locally') : t('Envoyer', 'Send')}
          >
            <ArrowUp size={21} />
          </button>
        {:else}
          <button
            type="button"
            class="round"
            title={t('Message vocal via Codex', 'Voice message via Codex')}
            onclick={record}
          >
            <Mic size={20} />
          </button>
        {/if}
      </form>
    {/if}
    <div class="caption">
      {#if recording}
        {t('30 s max · Écoute avant l’envoi', '30s max · Review before sending')}
      {:else if action}
        <ShieldCheck size={13} />{action.type === 'open'
          ? t('Ouvrir ', 'Open ') + folderNames[action.folder]
          : t('Commande locale · Hors ligne', 'Local command · Offline')}
      {:else if page === 'home' && !message}
        <button class="text-link" onclick={() => navigate('chat')}>
          <MessageCircle size={14} />{data.history.length
            ? t('Reprendre le chat', 'Continue chat')
            : t('Chat avec Codex', 'Chat with Codex')}
        </button>
      {:else}
        {t('Via Codex · Contexte limité à 4 échanges', 'Via Codex · Up to 4 recent exchanges')}
      {/if}
    </div>
  </div>
{/snippet}

<input
  type="file"
  hidden
  bind:this={picker}
  accept="image/png,image/jpeg,image/webp"
  onchange={() => {
    void attach(picker.files?.[0]);
    picker.value = '';
  }}
/>
<main
  data-color={data.prefs.color}
  data-scene={scene}
  data-page={page}
  class={[compact ? 'compact' : 'panel', { still, paused: minimized }]}
>
  {#if compact}
    {@render pet()}
    <div class="handle" data-tauri-drag-region="deep" title={t('Déplacer', 'Move')}>
      <GripVertical size={14} />{data.timer
        ? clock(remaining)
        : done
          ? '✓ Focus'
          : busy
            ? '•••'
            : hint
              ? '• Ghost'
              : 'Ghost'}
    </div>
  {:else}
    <header data-tauri-drag-region="deep">
      {#if page === 'home'}
        <strong><img alt="" src={logo} width="25" height="25" />OpenDive</strong>
        <button class="icon" title={t('Réglages', 'Settings')} onclick={() => navigate('settings')}>
          <Settings2 size={18} />
        </button>
      {:else}
        <button class="icon" title={t('Retour', 'Back')} onclick={back}>
          <ChevronLeft size={21} />
        </button>
        <strong>{titles[page]}</strong>
        {#if page === 'chat'}<button
            class="icon"
            title={t('Réglages', 'Settings')}
            onclick={() => navigate('settings')}
          >
            <SlidersHorizontal size={17} />
          </button>
        {:else}<button
            class="icon"
            title={data.prefs.pin ? t('Désépingler', 'Unpin') : t('Épingler', 'Pin')}
            onclick={pin}
          >
            {#if data.prefs.pin}<PinOff size={16} />{:else}<Pin size={16} />{/if}
          </button>{/if}
      {/if}
      {@render controls()}
    </header>
    {#key page}
      <div class="screen">
        {#if page === 'home'}
          {@render hero()}
          <div class="welcome">
            <h1 class={[{ long: greeting.length > 24 }]}>
              {greeting}{#if greeting.endsWith('Ghost')}<span>.</span>{/if}
            </h1>
            <p>
              {happy
                ? t('Merci, ça fait du bien.', 'Thanks, I needed that.')
                : mood === 'sleep'
                  ? t('Touche-moi pour me réveiller.', 'Tap me to wake me up.')
                  : data.timer
                    ? t('On avance à ton rythme.', 'At your own pace.')
                    : done
                      ? t('Tu as mérité une pause.', 'Time for a break.')
                      : t('Qu’est-ce qu’on fait ensemble ?', 'What shall we do together?')}
            </p>
          </div>
          <div class="tiles">
            <button onclick={() => navigate('focus')}>
              <span><Timer size={23} /></span>{data.timer ? clock(remaining) : 'Focus'}
            </button>
            <button onclick={() => navigate('tasks')}>
              <span><ListChecks size={23} /></span>{titles.tasks}{#if count}<i>{count}</i>{/if}
            </button>
            <button onclick={() => navigate('live')}>
              <span><AudioLines size={23} /></span>{t('Direct', 'Live')}
            </button>
          </div>
          {@render compose()}
        {:else if page === 'focus'}
          {@render hero()}
          <Focus
            {t}
            {now}
            bind:timer={data.timer}
            bind:minutes={data.minutes}
            sessions={data.sessions}
            {done}
            {start}
            reset={() => {
              done = '';
              data.timer = null;
            }}
          />
        {:else if page === 'tasks'}
          <Tasks
            {t}
            bind:tasks={data.tasks}
            {celebrate}
            active={!!data.timer}
            start={(name) => start(data.minutes, false, name)}
          />
        {:else if page === 'live'}
          {@render hero()}
          <Live {t} {now} bind:call bind:talking showError={notice} />
        {:else if page === 'settings'}
          <Settings
            {t}
            bind:prefs={data.prefs}
            {pin}
            erase={forget}
            {connect}
            {installed}
            {signed}
            {signing}
            help={() => destination('codex')}
            voice={() => navigate('live')}
          />
        {:else if page === 'tools'}
          <div class="scroll tools inner">
            <h3>{t('À partager dans le chat', 'Share in chat')}</h3>
            <button class="soft" onclick={() => picker.click()}>
              <ImagePlus size={19} />{t('Joindre une image', 'Attach an image')}<Plus size={16} />
            </button>
            <p class="detail">
              {t(
                'Tu peux aussi coller une capture d’écran dans le chat. Seul le bouton Envoyer la transmet.',
                'You can also paste a screenshot in chat. Only Send shares it.',
              )}
            </p>
            <h3>{t('Ouvrir sur mon ordinateur', 'Open on my computer')}</h3>
            <div class="destinations">
              {#each [['downloads', Download], ['documents', FileText], ['pictures', Images], ['desktop', Monitor]] as const as [name, Symbol]}
                <button class="soft" onclick={() => destination(name)}>
                  <Symbol size={20} />{folderNames[name]}
                </button>
              {/each}
            </div>
            <h3>{t('Commandes hors ligne', 'Offline commands')}</h3>
            <div class="card">
              {#each ['focus 15', t('note Acheter du pain', 'note Buy bread'), t('ouvre mes documents', 'open documents')] as text}
                <button
                  class="row"
                  onclick={() => {
                    message = text;
                    back();
                    void tick().then(() => field?.focus());
                  }}
                >
                  <span class="with-icon"><Command size={15} />{text}</span><ArrowRight size={15} />
                </button>
              {/each}
            </div>
            <p class="detail with-icon">
              <Keyboard size={16} />{t(
                'Échap pour revenir · Ctrl ou ⌘ K pour le chat',
                'Esc to go back · Ctrl or ⌘ K for chat',
              )}
            </p>
          </div>
        {:else}
          <div class="chat-head">
            <div class="avatar">{@render pet()}</div>
            <div>
              <b>Ghost</b>
              <p>
                {busy
                  ? t('Réflexion…', 'Thinking…')
                  : reading !== null
                    ? t('Lecture…', 'Speaking…')
                    : data.prefs.remember
                      ? t('Historique local', 'Local history')
                      : t('Chat temporaire', 'Temporary chat')}
              </p>
            </div>
            {#if data.history.length}
              <button
                class="link"
                disabled={busy}
                title={t('Effacer le chat', 'Clear chat')}
                onclick={() => {
                  if (confirmClear) forget();
                  else confirmClear = true;
                }}
              >
                {#if confirmClear}{t('Confirmer', 'Confirm')}{/if}<Trash2 size={16} />
              </button>
              {#if confirmClear}<button
                  class="icon"
                  title={t('Annuler', 'Cancel')}
                  onclick={() => (confirmClear = false)}
                >
                  <X size={15} />
                </button>{/if}
            {/if}
          </div>
          <div class="history scroll" bind:this={historyView}>
            {#if !data.history.length && !busy && !failed}
              <div class="empty">
                <Headphones size={33} />
                <h2>{t('Je t’écoute', 'I’m listening')}</h2>
                <p>
                  {t(
                    'Envoie du texte, une image ou un court message vocal. Ton compte ChatGPT passe par Codex.',
                    'Send text, an image or a short voice message. ChatGPT connects via Codex.',
                  )}
                </p>
                {#if !installed}
                  <button class="link" onclick={() => navigate('settings')}>
                    {t('Configurer Codex', 'Set up Codex')}<ArrowRight size={15} />
                  </button>
                {:else}
                  <button
                    class="soft"
                    onclick={() => {
                      message = t('Aide-moi à organiser ma journée.', 'Help me plan my day.');
                      field?.focus();
                    }}
                  >
                    {t('Organiser ma journée', 'Plan my day')}<ArrowRight size={15} />
                  </button>
                {/if}
              </div>
            {/if}
            {#each data.history as turn, i}
              <div class="user bubble">
                {#if turn.image}<Images size={15} />{/if}{#if turn.voice}<Mic
                    size={15}
                  />{/if}{turn.user}
              </div>
              <div class="reply bubble">{turn.reply}</div>
              <div class="reply-controls">
                <button class="icon" title={t('Copier', 'Copy')} onclick={() => copy(turn.reply, i)}>
                  {#if copied === i}<CheckCheck size={15} />{:else}<Copy size={15} />{/if}
                </button>
                <button
                  class="icon"
                  title={reading === i
                    ? t('Arrêter la lecture', 'Stop reading')
                    : t('Lire à voix haute', 'Read aloud')}
                  onclick={() => read(turn.reply, i)}
                >
                  {#if reading === i}<VolumeX size={16} />{:else}<Volume2 size={16} />{/if}
                </button>
              </div>
            {/each}
            {#if busy}
              <div class="user bubble">{question}</div>
              <div class="reply bubble">
                {#if partial}{partial}{:else}<LoaderCircle class="spin" size={16} />
                  {t('Un instant…', 'One moment…')}{/if}
              </div>
            {:else if failed}
              <div class="card failure" role="alert">
                {describe(failed, t)}
                <button class="link" onclick={() => navigate('settings')}>
                  {t('Réglages', 'Settings')}<ArrowRight size={15} />
                </button>
              </div>
            {/if}
          </div>
          {@render compose()}
        {/if}
      </div>
    {/key}
    {#if hint}
      <div role="status" class={['toast', { warn }]}>
        <span>{hint}</span><button class="icon" title={t('Fermer', 'Close')} onclick={() => (hint = '')}>
          <X size={15} />
        </button>
      </div>
    {/if}
  {/if}
</main>
