// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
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

  // Keyboard: 0-9 pick a digit, Enter checks, H reveals a hint.
  useEffect(() => {
    const onKey = (e) => {
      if (phase !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) setSelected(Number(e.key));
      else if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key.toLowerCase() === 'h') takeHint();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'loading' && !round) return <p className="muted center">Finding a puzzle…</p>;
  if (phase === 'error') {
    return (
      <div className="card center">
        <p className="notice error">{notice?.text}</p>
        <button className="btn" onClick={start}>Try again</button>
      </div>
    );
  }
  if (!round) return null;

  const pct = Math.min(100, (secondsLeft / round.totalSeconds) * 100);
  const playing = phase === 'playing';

  return (
    <section className="game" aria-label="Banana puzzle">
      <div className="game-top">
        <div className="timer" role="timer" aria-label={`${secondsLeft} seconds left`}>
          <div className="timer-fill" style={{ width: `${pct}%` }} data-low={secondsLeft <= 15} />
          <span>{secondsLeft}s</span>
        </div>
        <div className="pips" aria-label={`${round.attempts} of ${round.maxAttempts} attempts used`}>
          {Array.from({ length: round.maxAttempts }, (_, i) => (
            <span key={i} className={`pip${i < round.attempts || (phase === 'finished' && result?.status === 'lost') ? ' used' : ''}`} />
          ))}
        </div>
      </div>

      <motion.div
        key={round.id}
        className="puzzle-wrap"
        initial={reduceMotion ? false : { opacity: 0, y: 24, rotate: -2.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      >
        <motion.div animate={shakeControls} className={`puzzle${flash ? ' flash' : ''}`}>
          <img src={round.image} alt="A puzzle with one digit missing. Work out which digit goes in the gap." />
          {phase === 'finished' && result?.status === 'won' && <Burst />}
        </motion.div>
      </motion.div>

      <p className="notice-line" aria-live="polite">
        {notice && <span className={`notice ${notice.type}`}>{notice.text}</span>}
      </p>

      {playing && (
        <>
          <div className="pad" role="group" aria-label="Choose the missing digit">
            {DIGITS.map((d) => (
              <button key={d} type="button" className="digit" aria-pressed={selected === d} onClick={() => setSelected(d)}>
                {d}
              </button>
            ))}
          </div>

          <div className="actions">
            <button className="btn btn-primary" onClick={submit} disabled={selected === null || busy}>
              {selected === null ? 'Pick a digit' : `Check ${selected}`}
            </button>
            <button className="btn btn-ghost" onClick={takeHint} disabled={busy || round.hintsUsed >= 3}>
              {round.hintsUsed >= 3 ? 'No hints left' : `Hint ${round.hintsUsed + 1} of 3 (−15 pts)`}
            </button>
          </div>
          <p className="muted small center">Worth {round.basePoints} points plus speed and streak bonuses. Keys: 0–9, Enter, H.</p>

          <ul className="hints">
            <AnimatePresence initial={false}>
              {round.hints.map((h, i) => (
                <motion.li key={i} initial={{ opacity: 0, height: 0, x: -12 }} animate={{ opacity: 1, height: 'auto', x: 0 }}>
                  <strong>Hint {i + 1}.</strong> {h}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}

      <AnimatePresence>
        {phase === 'finished' && result && (
          <motion.div className="result card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {result.status === 'won' ? (
              <>
                <h2>
                  +<CountUp value={result.points.total} from={0} /> points
                </h2>
                <p className="muted">The missing digit was <strong>{result.solution}</strong>.</p>
                <dl className="breakdown">
                  <div><dt>Base</dt><dd>{result.points.base}</dd></div>
                  <div><dt>Speed bonus</dt><dd>+{result.points.speed}</dd></div>
                  <div><dt>Streak bonus</dt><dd>+{result.points.streak}</dd></div>
                </dl>
                <p className="small muted">Win streak: {user.currentStreak}</p>
              </>
            ) : (
              <>
                <h2>{result.status === 'expired' ? 'Time is up' : 'Out of tries'}</h2>
                <p className="muted">The missing digit was <strong>{result.solution}</strong>. Your streak reset to 0.</p>
              </>
            )}
            <div className="actions">
              <button className="btn btn-primary" onClick={start} autoFocus>Next puzzle</button>
              <Link className="btn btn-ghost" to="/leaderboard">Leaderboard</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
