import { useEffect, useState } from 'react';
import Setup from './screens/Setup.jsx';
import Editor from './screens/Editor.jsx';
import Host from './screens/Host.jsx';
import Audience from './screens/Audience.jsx';

// Routes: #/ (setup), #/editor/<gameId>, #/host, #/audience
function parseHash() {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  return { page: parts[0] || 'setup', param: parts[1] };
}

export default function App() {
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  switch (route.page) {
    case 'editor':
      return <Editor key={route.param} gameId={route.param} />;
    case 'host':
      return <Host />;
    case 'audience':
      return <Audience />;
    default:
      return <Setup />;
  }
}
