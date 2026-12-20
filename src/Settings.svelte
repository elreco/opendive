<script lang="ts">
  import {
    Check,
    Sun,
    MoonStar,
    Sunset,
    Clock3,
    ExternalLink,
    KeyRound,
    AudioLines,
    ArrowRight,
    LoaderCircle,
    Trash2,
  } from '@lucide/svelte';
  import type { Preferences, Translate } from './model';
  let {
    t,
    prefs = $bindable(),
    pin,
    erase,
    connect,
    installed,
    signing,
    signed,
    help,
    voice,
  }: {
    t: Translate;
    prefs: Preferences;
    pin: () => void;
    erase: () => void;
    connect: () => void;
    installed: boolean;
    signing: boolean;
    signed: boolean;
    help: () => void;
    voice: () => void;
  } = $props();
  let confirm = $state(false);
</script>

<div class="scroll settings">
  <h3>{t('Mon compagnon', 'My companion')}</h3>
  <div class="card">
    <label class="row">
      {t('Mon prénom', 'My name')}
      <input
        maxlength="24"
        type="text"
        autocomplete="off"
        placeholder={t('Facultatif', 'Optional')}
        bind:value={prefs.nick}
      />
    </label>
    <div class="row">
      {t('Langue', 'Language')}
      <div class="seg small">
        <button aria-pressed={prefs.fr} onclick={() => (prefs.fr = true)}>FR</button>
        <button aria-pressed={!prefs.fr} onclick={() => (prefs.fr = false)}>EN</button>
      </div>
    </div>
    <div class="row">
      {t('Casque', 'Headphones')}
      <div class="choices">
        {#each ['peach', 'lilac', 'mint'] as const as color, i}
          <button
            data-color={color}
            class="swatch"
            aria-pressed={prefs.color === color}
            aria-label={[t('Abricot', 'Apricot'), t('Lilas', 'Lilac'), t('Menthe', 'Mint')][i]}
            onclick={() => (prefs.color = color)}
          >
            {#if prefs.color === color}<Check size={16} strokeWidth={3} />{/if}
          </button>
        {/each}
      </div>
    </div>
    <div class="row vertical">
      {t('Personnalité dans le chat', 'Chat personality')}
      <div class="seg">
        {#each ['warm', 'direct', 'playful'] as const as tone, i}
          <button aria-pressed={prefs.tone === tone} onclick={() => (prefs.tone = tone)}>
            {[t('Douce', 'Warm'), t('Directe', 'Direct'), t('Joueuse', 'Playful')][i]}
          </button>
        {/each}
      </div>
    </div>
  </div>
  <h3>{t('Paysage', 'Landscape')}</h3>
  <div class="landscapes">
    {#each [['sunset', Sunset], ['night', MoonStar], ['dawn', Sun], ['auto', Clock3]] as const as [scene, SceneIcon], i}
      <button
        data-scene={scene}
        aria-pressed={prefs.scene === scene}
        onclick={() => (prefs.scene = scene)}
      >
        <SceneIcon size={20} />{[t('Soir', 'Dusk'), t('Nuit', 'Night'), t('Matin', 'Dawn'), 'Auto'][i]}
      </button>
    {/each}
  </div>
  <h3>{t('Bureau et sons', 'Desktop and sound')}</h3>
  <div class="card">
    <button class="row" role="switch" aria-checked={prefs.pin} onclick={pin}>
      {t('Toujours au premier plan', 'Always on top')}<i></i>
    </button>
    <button
      class="row"
      role="switch"
      aria-checked={prefs.motion}
      onclick={() => (prefs.motion = !prefs.motion)}
    >
      {t('Animations', 'Animations')}<i></i>
    </button>
    <button
      class="row"
      role="switch"
      aria-checked={prefs.chime}
      onclick={() => (prefs.chime = !prefs.chime)}
    >
      {t('Son en fin de focus', 'Focus completion chime')}<i></i>
    </button>
    <button
      class="row"
      role="switch"
      aria-checked={prefs.read}
      onclick={() => (prefs.read = !prefs.read)}
    >
      {t('Lire les réponses vocales', 'Read voice replies aloud')}<i></i>
    </button>
  </div>
  <p class="detail">
    {t(
      'Ghost respecte la réduction des animations du système. La lecture utilise une voix locale si disponible.',
      'Ghost follows system reduced motion. Read-aloud uses a local voice when available.',
    )}
  </p>
  <h3>ChatGPT</h3>
  <div class="card">
    <div class="row">
      <span class="with-icon">
        <KeyRound size={17} />
        {installed ? 'Codex CLI' : t('Installer Codex', 'Install Codex')}
      </span>
      {#if installed}
        <button class="link" onclick={connect}>
          {#if signing}<LoaderCircle class="spin" size={16} />{t('Annuler', 'Cancel')}
          {:else if signed}{t('Reconnecter', 'Reconnect')}
          {:else}{t('Se connecter', 'Sign in')}{/if}
        </button>
      {:else}
        <button class="link" onclick={help}>{t('Guide', 'Guide')}<ExternalLink size={14} /></button>
      {/if}
    </div>
    <button class="row" onclick={voice}>
      <span class="with-icon"><AudioLines size={17} />GPT-Live 1.2</span><span class="muted with-icon">
        {t('API payante', 'Paid API')}<ArrowRight size={16} />
      </span>
    </button>
  </div>
  <p class="detail">
    {signing
      ? t('Termine la connexion dans le navigateur.', 'Complete sign-in in your browser.')
      : t(
          'Le chat utilise le compte ChatGPT de Codex et ses limites. La clé Live reste séparée.',
          'Chat uses your Codex ChatGPT account and its limits. Live has a separate API key.',
        )}
  </p>
  <h3>{t('Confidentialité', 'Privacy')}</h3>
  <div class="card">
    <button
      class="row"
      role="switch"
      aria-checked={prefs.remember}
      onclick={() => (prefs.remember = !prefs.remember)}
    >
      {t('Conserver le chat ici', 'Remember chat locally')}<i></i>
    </button>
    <button
      class="row danger"
      onclick={() => {
        if (confirm) {
          erase();
          confirm = false;
        } else confirm = true;
      }}
    >
      {confirm
        ? t('Confirmer la suppression', 'Confirm deletion')
        : t('Effacer la conversation', 'Clear conversation')}<Trash2 size={16} />
    </button>
  </div>
  <p class="detail">
    {t(
      'Les tâches et réglages restent sur cet appareil. Si activé, l’historique garde les 24 derniers échanges en texte local, sans chiffrement. Les pièces jointes restent en mémoire le temps de l’envoi.',
      'Tasks and preferences stay on this device. Optional history keeps the last 24 exchanges as unencrypted local text. Attachments are held in memory until sent.',
    )}
  </p>
  <p class="footnote">OpenDive Ghost · 2.0.0</p>
</div>
