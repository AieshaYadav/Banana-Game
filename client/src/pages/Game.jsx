// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import AnnouncementBanner from '../components/AnnouncementBanner.jsx';
import Burst from '../components/Burst.jsx';
import CountUp from '../components/CountUp.jsx';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const FINISHED = ['won', 'lost', 'expired'];

export default function Game() {
  const { user, setUser } = useAuth();
  const reduceMotion = useReducedMotion();
  const shakeControls = useAnimationControls();

  const [phase, setPhase] = useState('loading'); // loading | playing | finished | error
  const [round, setRound] = useState(null);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [flash, setFlash] = useState(false);
  const deadline = useRef(0);
  const roundRef = useRef(null);
  roundRef.current = round;

  // Wrong answer: buzz the phone (Android), and on laptops shake the WHOLE screen plus the puzzle card.
  const shake = useCallback(() => {
    setFlash(true);
    setTimeout(() => setFlash(false), 520);
    try { navigator.vibrate?.([120, 60, 160]); } catch { /* not supported */ }
    if (reduceMotion) return; // respect the "reduce motion" accessibility setting
    shakeControls.start({ x: [0, -16, 16, -12, 12, -7, 7, 0], transition: { duration: 0.55 } });
    const root = document.getElementById('root');
    root.classList.remove('screen-shake');
    void root.offsetWidth; // restart the animation if it is already running
    root.classList.add('screen-shake');
    setTimeout(() => root.classList.remove('screen-shake'), 600);
  }, [reduceMotion, shakeControls]);

  const finish = useCallback((out) => {
    setResult(out);
    setPhase('finished');
    setNotice(null);
    if (out.user) setUser((u) => ({ ...u, ...out.user }));
    if (out.status !== 'won') shake();
  }, [setUser, shake]);

  const start = useCallback(async () => {
    setPhase('loading');
    setResult(null);
    setSelected(null);
    setNotice(null);
    try {
      const { round: r } = await api.startRound();
      setRound(r);
      deadline.current = Date.now() + r.remainingSeconds * 1000;
      setSecondsLeft(r.remainingSeconds);
      setPhase('playing');
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
      setPhase('error');
    }
  }, []);

  useEffect(() => { start(); }, [start]);

  // Countdown. The server owns the real clock; at zero we ask it to confirm.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    let cancelled = false;
    const id = setInterval(async () => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left > 0) return;
      clearInterval(id);
      for (let i = 0; i < 5 && !cancelled; i += 1) {
        try {
          const out = await api.getRound(roundRef.current.id);
          if (FINISHED.includes(out.status)) { finish(out); return; }
        } catch { /* try again */ }
        await new Promise((r) => setTimeout(r, 700));
      }
    }, 250);
    return () => { cancelled = true; clearInterval(id); };
  }, [phase, finish]);

  const submit = async () => {
    if (selected === null || busy || phase !== 'playing') return;
    setBusy(true);
    try {
      const res = await api.answer(round.id, selected);
      if (res.status === 'wrong') {
        shake();
        setRound((r) => ({ ...r, attempts: res.attempts, basePoints: res.basePoints }));
        setNotice({ type: 'error', text: `${selected} is not it. ${res.attemptsLeft} ${res.attemptsLeft === 1 ? 'try' : 'tries'} left.` });
        setSelected(null);
      } else {
        finish(res);
      }
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const takeHint = async () => {
    if (busy || phase !== 'playing' || round.hintsUsed >= 3) return;
    setBusy(true);
    try {
      const res = await api.hint(round.id);
      if (res.status === 'expired') { finish(res); return; }
      setRound((r) => ({ ...r, hintsUsed: res.level, hints: [...r.hints, res.hint], basePoints: res.basePoints }));
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const useFiftyFifty = async () => {
    if (busy || phase !== 'playing' || round.fiftyFiftyUsed) return;
    setBusy(true);
    try {
      const res = await api.fiftyFifty(round.id);
      if (res.status === 'expired') { finish(res); return; }
      setRound((r) => ({
        ...r,
        fiftyFiftyUsed: true,
        fiftyFiftyOptions: res.fiftyFiftyOptions,
        basePoints: res.basePoints,
      }));
      setSelected((cur) => (res.fiftyFiftyOptions.includes(cur) ? cur : null));
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  // Keyboard: 0-9 pick a digit, Enter checks, H reveals a hint, F triggers 50-50.
  useEffect(() => {
    const onKey = (e) => {
      if (phase !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) {
        const d = Number(e.key);
        if (!roundRef.current?.fiftyFiftyOptions || roundRef.current.fiftyFiftyOptions.includes(d)) {
          setSelected(d);
        }
      } else if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key.toLowerCase() === 'h') takeHint();
      else if (e.key.toLowerCase() === 'f') useFiftyFifty();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'loading' && !round) return <p className="muted center">Finding a fresh puzzle…</p>;
  if (phase === 'error') {
    return (
      <div className="card center">
        <p className="notice error">{notice?.text}</p>
        <button className="btn btn-primary" onClick={start}>Try again</button>
      </div>
    );
  }
  if (!round) return null;

  const pct = Math.min(100, (secondsLeft / round.totalSeconds) * 100);
  const playing = phase === 'playing';
  const winRate = user.roundsPlayed ? Math.round((user.roundsWon / user.roundsPlayed) * 100) : 0;

  return (
    <section className="game" aria-label="Banana puzzle">
      <AnnouncementBanner />
      <header className="dashboard-welcome">
        <div>
          <p className="eyebrow">YOUR PLAYER DASHBOARD</p>
          <h1>Welcome back, <span>{user.displayName}</span></h1>
          <p>Keep your momentum going — your next puzzle is ready.</p>
        </div>
        <Link className="dashboard-board-link" to="/leaderboard">View leaderboard <span aria-hidden="true">↗</span></Link>
      </header>

      <div className="dashboard-stats" aria-label="Your game statistics">
        <div className="dashboard-stat stat-points">
          <span>Lifetime points</span>
          <strong><CountUp value={user.totalPoints} /></strong>
          <small>Across every round</small>
        </div>
        <div className="dashboard-stat">
          <span>Rounds played</span>
          <strong>{user.roundsPlayed}</strong>
          <small>One more is waiting</small>
        </div>
        <div className="dashboard-stat">
          <span>Win rate</span>
          <strong>{winRate}%</strong>
          <small>{user.roundsWon} puzzles solved</small>
        </div>
        <div className="dashboard-stat stat-streak">
          <span>Best streak</span>
          <strong>{user.bestStreak} <small>🔥</small></strong>
          <small>Make it a new record</small>
        </div>
      </div>

      <header className="game-intro">
        <div className="game-intro-copy">
          <p className="eyebrow">YOUR NEXT BRAIN BREAK</p>
          <h2>One puzzle.<br /><span>Make it count.</span></h2>
          <p>Find the missing digit in 90 seconds. Use up to three hints if you need a nudge.</p>
        </div>
        <div className="game-intro-art" aria-hidden="true">
          <span className="art-sparkle">✳</span>
          <span className="art-banana">🍌</span>
          <span className="art-caption">PLAY<br />SMART</span>
        </div>
      </header>

      <div className="game-hud">
        <div className="timer" role="timer" aria-label={`${secondsLeft} seconds left`}>
          <div className="timer-fill" style={{ width: `${pct}%` }} data-low={secondsLeft <= 15} />
          <span>{secondsLeft}s remaining</span>
        </div>
        <div className="hud-meta">
          <span className="hud-pts" title="Base points before speed and streak bonuses">
            {round.basePoints} base pts
          </span>
          <div className="pips" aria-label={`${round.attempts} of ${round.maxAttempts} attempts used`}>
            {Array.from({ length: round.maxAttempts }, (_, i) => (
              <span key={i} className={`pip${i < round.attempts || (phase === 'finished' && result?.status === 'lost') ? ' used' : ''}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="game-grid">
        <div className="puzzle-stage">
          <div className="stage-head">
            <span>Spot the missing digit</span>
            <span className="stage-tag">{playing ? 'Live Round' : 'Round Complete'}</span>
          </div>
          <motion.div
            key={round.id}
            className="puzzle-wrap"
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 230, damping: 20 }}
          >
            <motion.div animate={shakeControls} className={`puzzle${flash ? ' flash' : ''}`}>
              <img src={round.image} alt="A puzzle with one digit missing. Work out which digit goes in the gap." />
              {phase === 'finished' && result?.status === 'won' && <Burst />}
            </motion.div>
          </motion.div>
          <p className="notice-line" aria-live="polite">
            {notice && <span className={`notice ${notice.type}`}>{notice.text}</span>}
          </p>
        </div>

        <div>
          {playing && (
            <div className="control-deck">
              <div className="deck-title">
                <h2>Choose Digit</h2>
                <span className="kbd-hint">Keys 0–9 · Enter</span>
              </div>

              <div className="pad" role="group" aria-label="Choose the missing digit">
                {DIGITS.map((d) => {
                  const eliminated = Array.isArray(round.fiftyFiftyOptions) && !round.fiftyFiftyOptions.includes(d);
                  const isFiftyChoice = Array.isArray(round.fiftyFiftyOptions) && round.fiftyFiftyOptions.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      className={`digit${eliminated ? ' eliminated' : ''}${isFiftyChoice ? ' choice-5050' : ''}`}
                      aria-pressed={selected === d}
                      disabled={eliminated}
                      onClick={() => setSelected(d)}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>

              {Array.isArray(round.fiftyFiftyOptions) && (
                <div className="fifty-banner" role="status">
                  <span>50-50 Active — Possible answers:</span>
                  <div className="fifty-choices">
                    {round.fiftyFiftyOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`fifty-chip${selected === opt ? ' on' : ''}`}
                        onClick={() => setSelected(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="actions">
                <button className="btn btn-primary" onClick={submit} disabled={selected === null || busy}>
                  {selected === null ? 'Pick a digit' : `Check ${selected}`}
                </button>
                <button className="btn" onClick={takeHint} disabled={busy || round.hintsUsed >= 3}>
                  {round.hintsUsed >= 3 ? 'No hints left' : <>Hint {round.hintsUsed + 1}/3 (−15) <span className="kbd-cap">H</span></>}
                </button>
                <button className="btn btn-fifty" onClick={useFiftyFifty} disabled={busy || round.fiftyFiftyUsed}>
                  {round.fiftyFiftyUsed ? '50-50 Active' : <>50-50 (−25) <span className="kbd-cap">F</span></>}
                </button>
              </div>
              <p className="muted small center">Plus up to +25 speed &amp; +25 streak bonuses.</p>

              <ul className="hints">
                <AnimatePresence initial={false}>
                  {round.hints.map((h, i) => (
                    <motion.li key={i} initial={{ opacity: 0, height: 0, x: -12 }} animate={{ opacity: 1, height: 'auto', x: 0 }}>
                      <strong>Hint {i + 1}.</strong> {h}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          )}

          <AnimatePresence>
            {phase === 'finished' && result && (
              <motion.div className="result card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                {result.status === 'won' ? (
                  <>
                    <span className="result-badge won">Puzzle Solved</span>
                    <h2>
                      <span className="pts-win">+<CountUp value={result.points.total} from={0} /></span> points
                    </h2>
                    <p className="muted">
                      The missing digit was <span className="solution-pill">{result.solution}</span>
                    </p>
                    <dl className="breakdown">
                      <div><dt>Base</dt><dd>{result.points.base}</dd></div>
                      <div><dt>Speed</dt><dd>+{result.points.speed}</dd></div>
                      <div><dt>Streak</dt><dd>+{result.points.streak}</dd></div>
                    </dl>
                    <p className="small muted">Active win streak: <strong>🔥 {user.currentStreak}</strong></p>
                  </>
                ) : (
                  <>
                    <span className="result-badge lost">{result.status === 'expired' ? 'Time Up' : 'Out of Tries'}</span>
                    <h2>{result.status === 'expired' ? 'Clock ran out' : 'Round lost'}</h2>
                    <p className="muted">
                      The missing digit was <span className="solution-pill">{result.solution}</span>. Your streak reset to 0.
                    </p>
                  </>
                )}
                <div className="actions">
                  <button className="btn btn-primary" onClick={start} autoFocus>Next puzzle</button>
                  <Link className="btn" to="/leaderboard">Leaderboard</Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
