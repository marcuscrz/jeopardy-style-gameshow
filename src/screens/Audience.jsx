import { useEffect, useState } from 'react';
import Stage from '../components/Stage.jsx';
import { loadSession, onChannelMessage, onSessionStorageChange, postChannelMessage } from '../lib/session.js';
import { APP_NAME } from '../../config.js';

// Display-only window for the projector. Mirrors whatever the host window broadcasts.
export default function Audience() {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    document.title = `${APP_NAME} — Audience`;
    const offChannel = onChannelMessage((msg) => {
      if (msg?.type === 'state') setSession(msg.session);
    });
    const offStorage = onSessionStorageChange(setSession);
    // Ask the host for the latest state (e.g. after this window was refreshed).
    postChannelMessage({ type: 'hello' });
    return () => {
      offChannel();
      offStorage();
    };
  }, []);

  if (!session) {
    return (
      <div className="audience waiting">
        <h1 className="brand big">{APP_NAME}</h1>
        <p>Waiting for the host to start a game…</p>
      </div>
    );
  }

  return (
    <div className="audience">
      <Stage session={session} />
    </div>
  );
}
