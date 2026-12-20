import type { Translate } from './model';

export function describe(reason: unknown, t: Translate) {
  const messages: Record<string, string> = {
    codex: t(
      'Installe Codex CLI, puis connecte ChatGPT dans les réglages.',
      'Install Codex CLI, then sign in with ChatGPT in settings.',
    ),
    login: t(
      'Connecte-toi avec ChatGPT dans les réglages ou avec « codex login ».',
      'Sign in with ChatGPT in settings or run “codex login”.',
    ),
    chat: t(
      'Vérifie ta connexion et ta version de Codex, puis réessaie.',
      'Check your connection and Codex version and try again.',
    ),
    media: t(
      'Accès au micro ou au partage indisponible. Vérifie les autorisations.',
      'Check your microphone and sharing permissions.',
    ),
    timeout: t('Délai dépassé. Réessaie dans un instant.', 'Timed out. Try again in a moment.'),
    message: t('Utilise 2 000 caractères maximum.', 'Use up to 2,000 characters.'),
    short: t('Enregistrement trop court. Réessaie.', 'Recording too short. Try again.'),
    key: t('Vérifie ta clé API OpenAI.', 'Check your OpenAI API key.'),
    api: t(
      'Vérifie ta clé, ton accès à GPT-Live et ta facturation.',
      'Check your API key, Live access and billing.',
    ),
    connect: t('Connexion interrompue. Le micro est coupé.', 'Call disconnected. Microphone off.'),
    unconfirmed: t(
      'Fin d’appel non confirmée par OpenAI. Vérifie ta consommation API.',
      'OpenAI did not confirm the end of the call. Check API usage.',
    ),
    codec: t(
      'Partage vidéo indisponible. Réessaie sans partager l’écran.',
      'Video unavailable. Try again without sharing your screen.',
    ),
    busy: t('Une demande est déjà en cours.', 'Another request is in progress.'),
    attachment: t(
      'Choisis une image PNG, JPG ou WebP de moins de 12 Mo.',
      'Choose a PNG, JPG or WebP under 12 MB.',
    ),
    audioModel: t(
      'Aucun modèle Codex compatible avec cet audio. Essaie le texte.',
      'No compatible Codex audio model. Try typing instead.',
    ),
    imageModel: t(
      'Aucun modèle Codex compatible avec cette image.',
      'No compatible Codex image model.',
    ),
    localVoice: t(
      'Aucune voix locale compatible. Vérifie les voix installées sur ton ordinateur.',
      'No compatible local voice. Check voices installed on your computer.',
    ),
    folder: t(
      'Impossible d’ouvrir cet emplacement sur cet appareil.',
      'Unable to open this destination on your device.',
    ),
    preview: t(
      'Cette action nécessite l’application de bureau.',
      'This action requires the desktop app.',
    ),
    window: t('La fenêtre n’a pas pu être modifiée.', 'The window could not be changed.'),
    storage: t(
      'Stockage local indisponible. Les modifications restent en mémoire.',
      'Local storage unavailable. Changes stay in memory.',
    ),
    limit: t('Limite de 60 tâches atteinte.', '60 task limit reached.'),
    copy: t(
      'Copie indisponible. Sélectionne le texte pour le copier.',
      'Cannot copy. Select the text to copy it.',
    ),
    active: t('Un minuteur est déjà en cours.', 'A timer is already running.'),
  };
  return messages[String(reason)] || messages.chat;
}
