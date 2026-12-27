import { UI_FONT_STACK } from '../../css/fontStacks';

// Kept inline in the floating dock's shadow root for both browser builds.
export const floatingControlsStyle = `
  :host { all: initial !important; display: contents !important; }
  [hidden] { display: none !important; }
  *, *::before, *::after { box-sizing: border-box; }

  .e-bnwh-dock {
    --ink: #172235;
    --muted: #526278;
    --line: #dce4ee;
    --surface: #f5f7fb;
    --bg: rgb(255 255 255 / 95%);
    --accent: #0b8f2a;
    --accent-hover: #087522;
    --accent-text: #097c24;
    --accent-bg: #ebfaef;
    --accent-line: #b5e4c0;
    --hover-line: #58c973;
    --brand-dot: #00b41e;
    --shadow: 0 10px 28px rgb(0 120 30 / 12%), 0 2px 6px rgb(12 25 47 / 8%);
    position: fixed;
    right: 20px;
    bottom: 24px;
    z-index: 2147483000;
    color: var(--ink);
    color-scheme: light;
    font: 13px/1.4 ${UI_FONT_STACK};
    text-align: start;
  }

  @media (prefers-color-scheme: dark) {
    .e-bnwh-dock {
      --ink: #eef2f8;
      --muted: #9aa7bc;
      --line: #2c384d;
      --surface: #1e2736;
      --bg: rgb(22 29 41 / 94%);
      --accent: #16a34a;
      --accent-hover: #15803d;
      --accent-text: #4ade80;
      --accent-bg: rgb(22 163 74 / 18%);
      --accent-line: rgb(74 222 128 / 32%);
      --hover-line: rgb(74 222 128 / 58%);
      --brand-dot: #22c55e;
      --shadow: 0 12px 32px rgb(0 0 0 / 45%), 0 2px 6px rgb(0 0 0 / 28%);
      color-scheme: dark;
    }
  }

  .e-bnwh-dock-panel {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid var(--accent-line);
    border-radius: 12px;
    background: var(--bg);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow);
    color: var(--ink);
  }

  .e-bnwh-dock-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .e-bnwh-dock-row-primary .e-bnwh-dock-collapse {
    margin-left: auto;
  }

  .e-bnwh-dock-row-character {
    padding-top: 6px;
    border-top: 1px solid var(--line);
  }

  .e-bnwh-dock-row-primary[hidden] + .e-bnwh-dock-row-character {
    padding-top: 0;
    border-top: 0;
  }

  .e-bnwh-dock-section-label {
    padding: 0 2px;
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    user-select: none;
  }

  .e-bnwh-dock-select {
    min-width: 100px;
    max-width: 170px;
    height: 30px;
    padding: 0 8px;
    border: 1px solid var(--accent-line);
    border-radius: 8px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-weight: 600;
    text-overflow: ellipsis;
    cursor: pointer;
  }

  .e-bnwh-dock-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--bg);
    color: var(--muted);
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }

  .e-bnwh-dock-icon-btn:hover {
    border-color: var(--hover-line);
    background: var(--accent-bg);
    color: var(--accent-text);
  }

  .e-bnwh-dock-brand {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 4px;
    color: var(--accent-text);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.02em;
    user-select: none;
    white-space: nowrap;
  }

  .e-bnwh-dock-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--brand-dot);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--brand-dot) 22%, transparent);
  }

  .e-bnwh-dock-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .e-bnwh-dock-btn {
    min-height: 30px;
    padding: 0 11px;
    border: 1px solid var(--accent-line);
    border-radius: 8px;
    background: var(--bg);
    color: var(--accent-text);
    font: inherit;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }

  .e-bnwh-dock-btn:hover {
    border-color: var(--hover-line);
    background: var(--accent-bg);
  }

  .e-bnwh-dock-btn-primary {
    border-color: var(--accent);
    background: var(--accent);
    color: #fff;
  }

  .e-bnwh-dock-btn-primary:hover {
    border-color: var(--accent-hover);
    background: var(--accent-hover);
  }

  .e-bnwh-dock-btn-ghost {
    border-color: var(--line);
    background: var(--surface);
    color: var(--muted);
  }

  .e-bnwh-dock-btn-ghost:hover {
    border-color: var(--hover-line);
    background: var(--accent-bg);
    color: var(--accent-text);
  }

  .e-bnwh-dock-divider {
    flex: none;
    width: 1px;
    height: 18px;
    background: var(--line);
  }

  .e-bnwh-dock-collapse {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .e-bnwh-dock-collapse:hover {
    background: var(--surface);
    color: var(--ink);
  }

  .e-bnwh-dock-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 12px 0 10px;
    border: 1px solid var(--accent-line);
    border-radius: 999px;
    background: var(--bg);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    box-shadow: var(--shadow);
    color: var(--accent-text);
    font: inherit;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.02em;
    white-space: nowrap;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
  }

  .e-bnwh-dock-pill:hover {
    border-color: var(--accent);
    background: var(--accent-bg);
    transform: translateY(-1px);
  }

  :is(button, select):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  @media (max-width: 620px) {
    .e-bnwh-dock {
      right: 12px;
      bottom: 16px;
      max-width: calc(100vw - 24px);
    }
    .e-bnwh-dock-row {
      flex-wrap: wrap;
    }
    .e-bnwh-dock-select {
      max-width: 135px;
    }
    .e-bnwh-dock-brand-text {
      display: none;
    }
  }
`;
