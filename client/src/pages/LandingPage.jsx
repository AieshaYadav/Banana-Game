// Code generated with AI assistance, declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AnnouncementBanner from '../components/AnnouncementBanner.jsx';

const FOUNDATIONS = [
  {
    number: '01',
    icon: '⌘',
    title: 'Version control',
    text: 'A focused client and server structure keeps features clear and changes reviewable.',
  },
  {
    number: '02',
    icon: '↯',
    title: 'Event-driven play',
    text: 'Every click, keypress and countdown tick has an immediate purpose in the round.',
  },
  {
    number: '03',
    icon: '⇄',
    title: 'Interoperability',
    text: 'The server connects the game to MongoDB and the external Banana puzzle API.',
  },
  {
    number: '04',
    icon: '◉',
    title: 'Virtual identity',
    text: 'Your account, private profile and saved score make every run yours.',
  },
];

export default function LandingPage() {
  const [roleMode, setRoleMode] = useState('player');
  const isAdminMode = roleMode === 'admin';

  return (
    <div className="landing">
      <AnnouncementBanner />
      <motion.section
        className="landing-hero"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="landing-copy">
          <span className="landing-kicker"><span className="status-dot" /> A fresh puzzle is waiting</span>
          <h1>A little logic.<br /><span>A lot of bananas.</span></h1>
          <p className="landing-lede">
            Spot the missing number, trust your instincts and build a streak one smart guess at a time.
          </p>

          <div className="role-chooser" role="tablist" aria-label="Choose how to enter Banana Quest" data-role={roleMode}>
            <span className="role-slider" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={!isAdminMode}
              className={`role-tab${!isAdminMode ? ' on' : ''}`}
              onClick={() => setRoleMode('player')}
            >
              🎮 Player
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isAdminMode}
              className={`role-tab${isAdminMode ? ' on' : ''}`}
              onClick={() => setRoleMode('admin')}
            >
              🛡️ Admin
            </button>
          </div>

          {isAdminMode ? (
            <>
              <p className="role-note">
                Administrators do not need to create an account — sign in directly with your admin credentials.
              </p>
              <div className="landing-actions">
                <Link className="btn btn-primary landing-cta" to="/login?role=admin">Sign in as Admin <span aria-hidden="true">↗</span></Link>
                <Link className="landing-secondary" to="/leaderboard">See the leaderboard <span aria-hidden="true">→</span></Link>
              </div>
            </>
          ) : (
            <div className="landing-actions">
              <Link className="btn btn-primary landing-cta" to="/register">Create your account <span aria-hidden="true">↗</span></Link>
              <Link className="landing-secondary" to="/login">Player log in <span aria-hidden="true">→</span></Link>
              <Link className="landing-secondary" to="/leaderboard">Leaderboard</Link>
            </div>
          )}

          <div className="landing-proof">
            <span><strong>90</strong> seconds</span>
            <span><strong>3</strong> smart hints + <strong>50-50</strong></span>
            <span><strong>∞</strong> bragging rights</span>
          </div>
        </div>

        <div className="landing-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <span className="landing-spark sparkle-one" aria-hidden="true">✳</span>
          <span className="landing-spark sparkle-two" aria-hidden="true">✦</span>
          <div className="landing-fruit" aria-hidden="true">🍌</div>
          <div className="preview-card">
            <span className="preview-label"><span className="status-dot" /> QUICK THINK</span>
            <div className="preview-equation" aria-hidden="true">
              <span>8</span><span className="preview-operator">+</span><span>?</span><span className="preview-operator">=</span><span>13</span>
            </div>
            <span className="preview-caption">Can you crack it?</span>
          </div>
          <span className="floating-chip chip-fast">⚡ 90 sec</span>
          <span className="floating-chip chip-hint">💡 3 hints</span>
        </div>
      </motion.section>

      <section className="landing-how" id="how-it-works" aria-labelledby="how-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">EASY TO START · HARD TO PUT DOWN</p>
            <h2 id="how-title">Your next brain break, sorted.</h2>
          </div>
          <p>Quick rounds built for curious minds and friendly competition.</p>
        </div>
        <div className="how-grid">
          <article className="how-card">
            <span className="how-icon">◌</span>
            <span className="how-number">01 / LOOK</span>
            <h3>Read the puzzle</h3>
            <p>Study the Banana API puzzle and spot the number that belongs in the gap.</p>
          </article>
          <article className="how-card">
            <span className="how-icon">⌁</span>
            <span className="how-number">02 / SOLVE</span>
            <h3>Make your move</h3>
            <p>Choose a digit before the timer runs out. Use a hint if you need a nudge.</p>
          </article>
          <article className="how-card">
            <span className="how-icon">↗</span>
            <span className="how-number">03 / RISE</span>
            <h3>Grow your streak</h3>
            <p>Earn points for a solve, keep your streak alive and climb the leaderboard.</p>
          </article>
        </div>
      </section>

      <section className="foundations" aria-labelledby="foundations-title">
        <div className="foundations-heading">
          <p className="eyebrow">MORE THAN A GAME</p>
          <h2 id="foundations-title">Built to show how software works.</h2>
          <p>Four software engineering ideas, brought to life in one playable project.</p>
        </div>
        <div className="foundation-grid">
          {FOUNDATIONS.map((item) => (
            <article className="foundation-card" key={item.number}>
              <div className="foundation-top"><span className="foundation-icon" aria-hidden="true">{item.icon}</span><span>{item.number}</span></div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-bottom">
        <div>
          <p className="eyebrow">READY WHEN YOU ARE</p>
          <h2>Make your first guess count.</h2>
          <p>Join the game, save your score and see where your streak takes you.</p>
        </div>
        <Link className="btn btn-primary" to="/register">Let’s play <span aria-hidden="true">↗</span></Link>
      </section>

      <footer className="landing-footer">
        <span>🍌 Banana Quest</span>
        <span>Powered by curiosity and the Banana API.</span>
        <span>
          <Link to="/login">Player log in</Link> · <Link to="/login?role=admin">Admin sign in</Link>
        </span>
      </footer>
    </div>
  );
}
