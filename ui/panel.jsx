import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

function Icon({ name, size = 18, ...props }) {
  const paths = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    signal: <><path d="M4 19v-3m5 3v-7m5 7V8m5 11V4"/></>,
    key: <><circle cx="8" cy="9" r="4"/><path d="m11 12 8 8m-4-4 3-3m-6 0 3-3"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

function CopyButton({ value, label = 'Copy token', compact = false }) {
  const [state, setState] = useState('');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const input = document.createElement('textarea');
        input.value = value; input.style.position = 'fixed'; input.style.opacity = '0';
        document.body.append(input); input.select();
        const ok = document.execCommand('copy'); input.remove();
        if (!ok) throw new Error('Copy unavailable');
      }
      setState('Copied');
    } catch { setState('Select and copy manually'); }
    clearTimeout(timer.current); timer.current = setTimeout(() => setState(''), 3000);
  }
  return <button type="button" className={compact ? 'button small' : 'button copy-button'} disabled={!value} onClick={copy} aria-label={label}><Icon name={state === 'Copied' ? 'check' : 'copy'}/>{state || label}</button>;
}

function App() {
  const [connection, setConnection] = useState('testing');
  const [test, setTest] = useState(0);
  const [presets, setPresets] = useState(null);
  const [presetError, setPresetError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [showTokens, setShowTokens] = useState(false);
  const [target, setTarget] = useState('');
  const [secret, setSecret] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true, pending = false;
    const controller = new AbortController();
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch('/preset-tokens', { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load shared tokens');
        if (active) { setPresets(data); setPresetError(''); }
      } catch (err) { if (active) setPresetError(err.message); }
      finally { pending = false; }
    }
    refresh();
    const poll = setInterval(refresh, 60000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { active = false; controller.abort(); clearInterval(poll); clearInterval(clock); };
  }, []);

  useEffect(() => {
    let active = true, passed = false;
    setConnection('testing');
    const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/connection-test`);
    const timer = setTimeout(() => { if (active) setConnection('failed'); socket.close(); }, 10000);
    socket.onmessage = event => {
      if (event.data === 'Connection succeeded') { passed = true; clearTimeout(timer); if (active) setConnection('connected'); }
    };
    socket.onerror = () => { clearTimeout(timer); if (active) setConnection('failed'); };
    socket.onclose = () => { clearTimeout(timer); if (active && !passed) setConnection('failed'); };
    return () => { active = false; clearTimeout(timer); socket.close(); };
  }, [test]);

  async function generate(event) {
    event.preventDefault(); setGenerating(true); setResult(null); setError('');
    try {
      const response = await fetch('/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target: target.trim(), secret }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Token generation failed');
      setResult(data);
    } catch (err) { setError(err.message); }
    finally { setSecret(''); setGenerating(false); }
  }

  const remaining = presets ? Math.max(0, presets.expiresAt - Math.floor(now / 1000)) : 0;
  const expires = presets ? `${Math.floor(remaining / 3600)}h ${Math.floor(remaining % 3600 / 60)}m` : '—';
  const statusLabel = connection === 'connected' ? 'WebSocket connected' : connection === 'testing' ? 'Testing connection' : 'Connection failed';
  const serverInfo = [
    { host: 'bagelsmp.com', name: 'Bagel SMP', tag: 'SMP', symbol: 'B', color: 'peach' },
    { host: 'xena.wtf', name: 'Xena', tag: 'MULTIPLAYER', symbol: 'X', color: 'purple' },
    { host: 'crackedpvp.club', name: 'CrackedPvP', tag: 'PVP', symbol: 'C', color: 'mint' },
  ];
  return <>
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><i/><i/><i/></span>relay<span className="version">26.2</span></a><nav aria-label="Main navigation"><a className="active" href="#servers">Dashboard</a><a href="#guide">How to connect <span>↗</span></a></nav><span className="top-note"><span className="dot"/> SELF-HOSTED RELAY</span></header>
    <main>
      <section className="hero"><div><p className="eyebrow"><span className="tiny-square"/> YOUR GATEWAY TO THE GAME</p><h1>Less setup.<br/><span>More playing.</span></h1><p className="hero-copy">Grab a token, connect your client, and get back to your world. Your relay, all in one place.</p></div><div className="connection-panel"><div className="panel-top"><span className="eyebrow">CONNECTION CHECK</span><Icon name="signal"/></div><div className={`connection-status ${connection}`} role="status"><span className="status-orbit"><span/></span><h2>{connection === 'connected' ? 'You’re connected.' : connection === 'testing' ? 'Checking the line…' : 'Let’s reconnect.'}</h2></div><p>{connection === 'connected' ? 'Your browser can reach the relay over WebSocket.' : connection === 'testing' ? 'Opening a test connection to your relay.' : 'The WebSocket test failed. Check that your relay is running.'}</p><div className="connection-bottom"><span className="mono">{location.host}</span><button className="icon-button" type="button" aria-label="Retest WebSocket connection" onClick={() => setTest(value => value + 1)}><Icon name="refresh"/></button></div></div></section>

      <section id="servers" className="servers-section"><div className="section-heading"><div><p className="eyebrow">PICK YOUR DESTINATION</p><h2>Ready-to-play tokens<span className="count">03</span></h2><p>Shared access to the usual favorites. No secret needed.</p></div><span className="refresh-label"><Icon name="refresh" size={14}/> Auto-refresh enabled</span></div>
      <fieldset className="server-fieldset"><legend className="sr-only">Pre-generated tokens for popular servers</legend><div className="server-grid">{serverInfo.map((server, index) => {
        const entry = presets?.servers.find(item => item.target === `${server.host}:25565`);
        const expired = !remaining;
        return <article className="server-card" key={server.host}><div className="card-top"><span className={`server-symbol ${server.color}`}>{server.symbol}</span><span className="server-tag">{server.tag}</span><span className="card-number">0{index + 1}</span></div><h3>{server.name}</h3><p className="server-address mono">{server.host}</p><div className="token-preview"><Icon name="key" size={14}/><input aria-label={`${server.name} token`} value={entry && (!expired || showTokens) ? entry.token : ''} type={showTokens ? 'text' : 'password'} readOnly placeholder={presetError ? 'Tokens unavailable' : 'Loading token…'}/></div><CopyButton value={entry && !expired ? entry.token : ''}/><div className="card-footer"><span className={`dot ${expired ? 'muted' : ''}`}/>{!entry ? 'Waiting for token' : expired ? 'Refreshing expired token' : '24-hour access'}<span><Icon name="clock" size={12}/> {entry ? expires : '—'} left</span></div></article>;
      })}</div><div className="token-toolbar"><span role="status">{presetError ? `${presetError}. Retrying every minute.` : presets ? `Next expiry: ${new Date(presets.expiresAt * 1000).toLocaleString()}` : 'Fetching shared tokens…'}</span><button type="button" className="text-button" onClick={() => setShowTokens(value => !value)}><Icon name="eye" size={14}/>{showTokens ? 'Hide tokens' : 'Show tokens'}</button></div></fieldset></section>

      <section className="lower-grid"><div className="custom-panel"><div className="section-heading"><div><p className="eyebrow">GO YOUR OWN WAY</p><h2>Different server?</h2><p>Generate a private token for your next destination.</p></div><span className="outline-icon"><Icon name="key"/></span></div><form onSubmit={generate}><fieldset><legend className="sr-only">Generate token</legend><label htmlFor="target">Server address <span>REQUIRED</span></label><div className="input-wrap"><Icon name="globe"/><input id="target" name="target" value={target} onChange={event => setTarget(event.target.value)} required maxLength={320} placeholder="play.example.com:25565" autoComplete="off" spellCheck="false"/></div><label htmlFor="secret">Relay secret <span>KEPT PRIVATE</span></label><div className="input-wrap"><Icon name="key"/><input id="secret" name="secret" type="password" value={secret} onChange={event => setSecret(event.target.value)} required autoComplete="off" placeholder="Enter your relay secret"/></div><p className="field-help">Your secret generates tokens. Only share the generated token.</p><button type="submit" className="button primary" disabled={generating}>{generating ? 'Generating…' : 'Generate token'}<Icon name="arrow"/></button>{error && <p className="feedback error" role="alert">{error}</p>}{result && <div className="generated-result" role="status"><p><Icon name="check" size={15}/> Token ready · valid for 1 hour</p><label className="sr-only" htmlFor="generated-token">Generated token for {result.target}</label><textarea id="generated-token" readOnly value={result.token} rows={3}/><CopyButton value={result.token} compact/></div>}</fieldset></form></div>
      <aside id="guide" className="guide-panel"><p className="eyebrow">FROM HERE TO IN-GAME</p><h2>Three steps. That’s it.</h2><ol className="steps"><li><span>01</span><div><h3>Copy a server token</h3><p>Choose a shared token above, or generate one for your own server.</p></div></li><li><span>02</span><div><h3>Add your relay</h3><p>Use this address in your Eaglercraft client.</p><code>{location.protocol === 'https:' ? 'wss' : 'ws'}://{location.host}</code><CopyButton compact label="Copy address" value={`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`}/></div></li><li><span>03</span><div><h3>Paste, connect, play</h3><p>Paste your token into the client’s access token field. Use the matching server address.</p></div></li></ol><div className="guide-note"><Icon name="clock"/><p>Tokens have an expiration date.<br/><span>Come back for a fresh one when yours runs out.</span></p></div></aside></section>
      <section className="changelog"><div><p className="eyebrow">UNDER THE HOOD</p><h2>Latest updates</h2></div><div className="update-list"><p><time>DEC 07, 2026</time><span>Fixed server routing with Minecraft DNS SRV support.</span><span className="update-tag">FIX</span></p><p><time>DEC 07, 2026</time><span>Added the web panel, token generation, and shared server tokens.</span><span className="update-tag">NEW</span></p><p><time>DEC 07, 2026</time><span>Updated dependencies to resolve five high-severity package findings.</span><span className="update-tag">SECURITY</span></p></div></section>
      <footer><span className="footer-brand">relay<span> / 26.2</span></span><p>Built for your next session.</p><span className={`footer-status ${connection}`}><span className="dot"/>{statusLabel}</span></footer>
    </main>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
