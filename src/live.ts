// Keep media lifetime independent of the UI. A user can cancel even while
// a native permission prompt is open or an SDP offer is in flight.
export const liveLimit = 180;

export function mediaSupport() {
  const devices = navigator.mediaDevices;
  return {
    voice: !!devices?.getUserMedia && typeof RTCPeerConnection !== 'undefined',
    screen: !!devices?.getDisplayMedia,
  };
}

type Hooks = {
  offer: (sdp: string) => Promise<string>;
  started: () => void;
  caption: (text: string) => void;
  closed: (reason: string) => void;
  unconfirmed: () => void;
};

export function liveSession(hooks: Hooks) {
  const tracks: MediaStreamTrack[] = [];
  let peer: RTCPeerConnection | undefined;
  let channel: RTCDataChannel | undefined;
  let output: HTMLAudioElement | undefined;
  let cancelIce: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let closed = false;
  let released = false;
  let started = false;
  let caption = '';

  function release(confirmed: boolean) {
    if (released) return;
    released = true;
    clearTimeout(timer);
    channel?.close();
    peer?.close();
    if (started && !confirmed) hooks.unconfirmed();
  }

  function stop(reason = '', confirmed = false) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    cancelIce?.();
    tracks.forEach((t) => t.stop());
    if (output) {
      output.pause();
      output.srcObject = null;
    }
    hooks.closed(reason);
    // Drop capture immediately. Only the transport needs to stay open
    // for the server to acknowledge our close and finalize usage.
    if (started && !confirmed && channel?.readyState === 'open' && reason !== 'connect') {
      timer = setTimeout(() => release(false), 15_000);
      try {
        channel.send(JSON.stringify({ type: 'session.close' }));
        return;
      } catch {
        // The channel can disappear between checking its state and send().
      }
    }
    release(confirmed);
  }

  function lost() {
    if (closed) release(false);
    else stop('connect');
  }

  function keep(stream: MediaStream, kind: 'audio' | 'video') {
    for (const track of stream.getTracks()) {
      if (closed) track.stop();
      else {
        tracks.push(track);
        track.onended = () => stop();
      }
    }
    const selected = stream.getTracks().find((t) => t.kind === kind && t.readyState === 'live');
    if (!selected || closed) throw new Error('media');
    return selected;
  }

  function receive(event: MessageEvent) {
    if (released) return;
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'session.closed') {
        if (closed) release(true);
        else stop(data.reason === 'connection_lost' ? 'connect' : '', true);
        return;
      }
      if (closed) return;
      if (data.type === 'session.started' && !started) {
        started = true;
        clearTimeout(timer);
        timer = setTimeout(() => stop('limit'), liveLimit * 1000);
        hooks.started();
      } else if (data.type === 'error' && data.error?.code !== 'missing_scope') {
        stop('connect');
      } else if (
        data.type === 'session.delegation.created' &&
        data.delegation?.target === 'client'
      ) {
        channel?.send(
          JSON.stringify({
            type: 'session.commentary.append',
            event_id: crypto.randomUUID(),
            delegation_id: data.delegation.id,
            content: 'No desktop tools are available. Nothing was changed.',
          }),
        );
      } else if (data.type === 'session.input_transcript.delta') {
        caption = '';
      } else if (
        data.type === 'session.output_transcript.delta' &&
        typeof data.delta === 'string'
      ) {
        caption = (caption + data.delta).slice(-180);
        hooks.caption(caption);
      }
    } catch {
      stop('connect');
    }
  }

  async function start(screen: boolean) {
    if (closed || peer) return;
    timer = setTimeout(() => stop('timeout'), 45_000);
    let fallback = 'media';
    try {
      const pc = (peer = new RTCPeerConnection());
      const devices = navigator.mediaDevices;
      // getDisplayMedia requires transient user activation. Always let the
      // platform picker ask for the target. System audio is never requested.
      const display = screen
        ? keep(await devices.getDisplayMedia({ video: true, audio: false }), 'video')
        : null;
      const mic = keep(await devices.getUserMedia({ audio: true, video: false }), 'audio');
      fallback = 'connect';
      output = new Audio();
      pc.onconnectionstatechange = () => {
        if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) lost();
      };
      pc.ontrack = ({ track }) => {
        if (closed || !output || track.kind !== 'audio') return;
        output.srcObject = new MediaStream([track]);
        output.play().catch(() => stop('media'));
      };
      channel = pc.createDataChannel('oai-events');
      channel.onmessage = receive;
      channel.onerror = channel.onclose = lost;
      pc.addTrack(mic);
      const video = display ? pc.addTransceiver(display, { direction: 'sendonly' }) : null;
      if (closed) return;
      await pc.setLocalDescription(await pc.createOffer());
      if (closed) return;
      if (pc.iceGatheringState !== 'complete') {
        await new Promise<void>((resolve) => {
          cancelIce = resolve;
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') resolve();
          };
        });
      }
      if (closed) return;
      const sdp = pc.localDescription?.sdp;
      if (!sdp) return stop('connect');
      if (video && !sdp.includes('H264/90000')) return stop('codec');
      const answer = await hooks.offer(sdp);
      if (closed) return;
      await pc.setRemoteDescription({ type: 'answer', sdp: answer });
      if (video && video.currentDirection !== 'sendonly') stop('codec');
    } catch (e) {
      stop(typeof e === 'string' ? e : fallback);
    }
  }
  function mute(value: boolean) {
    for (const track of tracks) if (track.kind === 'audio') track.enabled = !value;
  }
  return { start, stop, mute };
}
