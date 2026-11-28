(function () {
  'use strict';

  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  function createSession({ callId, peerId, role, mode = 'audio', roomId = '', localStream = null, onRemoteStream, onStateChange }) {
    const apiFetch = window.EhoserUI.apiFetch;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const pendingCandidates = [];
    let closed = false;
    let lastSignalId = 0;
    let pollTimer = null;
    let startedOffer = false;

    if (localStream) {
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
    }

    const sendSig = async (type, payload = {}) => {
      if (closed) return;
      try {
        await apiFetch('/api/rtc/signal', {
          method: 'POST',
          body: JSON.stringify({ callId, toUserId: Number(peerId), mode, roomId: roomId || callId, type, payload })
        });
      } catch {}
    };

    pc.onicecandidate = (e) => {
      if (e.candidate && !closed) {
        sendSig('ice', e.candidate.toJSON ? e.candidate.toJSON() : e.candidate);
      }
    };

    pc.ontrack = (e) => {
      if (typeof onRemoteStream === 'function') {
        const stream = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);
        onRemoteStream(stream);
      }
    };

    pc.onconnectionstatechange = () => {
      if (typeof onStateChange === 'function') onStateChange(pc.connectionState);
    };

    async function flushCandidates() {
      while (pendingCandidates.length) {
        const c = pendingCandidates.shift();
        try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
      }
    }

    async function handleSignal(sig) {
      let payload = {};
      try { payload = JSON.parse(sig.payload_json || '{}'); } catch {}

      if (sig.signal_type === 'accept' && role === 'caller' && !startedOffer) {
        startedOffer = true;
        if (typeof onStateChange === 'function') onStateChange('connecting');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendSig('offer', { type: offer.type, sdp: offer.sdp });
      } else if (sig.signal_type === 'offer') {
        if (typeof onStateChange === 'function') onStateChange('connecting');
        await pc.setRemoteDescription(new RTCSessionDescription(payload));
        await flushCandidates();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendSig('answer', { type: answer.type, sdp: answer.sdp });
      } else if (sig.signal_type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(payload));
        await flushCandidates();
      } else if (sig.signal_type === 'ice' && payload && payload.candidate) {
        if (pc.remoteDescription) {
          try { await pc.addIceCandidate(new RTCIceCandidate(payload)); } catch {}
        } else {
          pendingCandidates.push(payload);
        }
      } else if (sig.signal_type === 'reject' || sig.signal_type === 'hangup') {
        close();
        if (typeof onStateChange === 'function') onStateChange(sig.signal_type === 'reject' ? 'rejected' : 'ended');
      }
    }

    async function poll() {
      if (closed) return;
      try {
        const data = await apiFetch(`/api/rtc/signals?callId=${encodeURIComponent(callId)}&after=${lastSignalId}`);
        for (const sig of data.signals || []) {
          lastSignalId = Math.max(lastSignalId, Number(sig.id || 0));
          await handleSignal(sig);
        }
      } catch {}
    }

    pollTimer = setInterval(poll, 1100);
    poll();

    if (role === 'callee') {
      sendSig('accept', { ok: true });
    }

    async function replaceStream(newStream) {
      if (!newStream) return;
      const senders = pc.getSenders();
      for (const track of newStream.getTracks()) {
        const match = senders.find((s) => s.track && s.track.kind === track.kind);
        if (match) await match.replaceTrack(track);
        else pc.addTrack(track, newStream);
      }
    }

    function close() {
      if (closed) return;
      closed = true;
      if (pollTimer) clearInterval(pollTimer);
      try { pc.close(); } catch {}
    }

    async function hangup() {
      await sendSig('hangup', {});
      close();
    }

    return { pc, replaceStream, hangup, close };
  }

  window.GoldenRTC = { createSession };
})();
