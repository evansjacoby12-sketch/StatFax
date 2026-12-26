export const SPORT_UI = Object.freeze({
  mlb: Object.freeze({
    id: 'mlb',
    label: 'MLB',
    primaryViews: [
      { id: 'board', label: 'Board', icon: 'Rows3', desc: 'Ranked board' },
      { id: 'games', label: 'Games', icon: 'CalendarDays', desc: 'Game-by-game' },
      { id: 'pitchers', label: 'Pitchers', icon: 'Radar', desc: 'Pitcher vulnerability' },
      { id: 'weather', label: 'Weather', icon: 'CloudSun', desc: 'Weather report' },
      { id: 'results', label: 'Results', icon: 'ChartNoAxesCombined', desc: 'Model results + tracked tickets' },
    ],
    mobileViews: [
      { id: 'board', label: 'Board', icon: 'Rows3' },
      { id: 'games', label: 'Games', icon: 'CalendarDays' },
      { id: 'pitchers', label: 'Pitchers', icon: 'Radar' },
      { id: 'results', label: 'Results', icon: 'ChartNoAxesCombined' },
    ],
  }),
  nfl: Object.freeze({
    id: 'nfl',
    label: 'NFL',
    // Disable NFL for the current MLB-focused season. Set `true` (or remove the
    // line) next season to re-enable the switcher + pipeline without other changes.
    enabled: false,
    primaryViews: [
      { id: 'signals', label: 'Signals', icon: 'Zap' },
      { id: 'bet-lab', label: 'Bet Lab', icon: 'Beaker' },
      { id: 'fantasy', label: 'Fantasy Lab', icon: 'Trophy' },
      { id: 'performance', label: 'Performance', icon: 'Gauge' },
    ],
    mobileViews: [
      { id: 'signals', label: 'Signals', icon: 'Zap' },
      { id: 'bet-lab', label: 'Bet Lab', icon: 'Beaker' },
      { id: 'fantasy', label: 'Fantasy', icon: 'Trophy' },
      { id: 'performance', label: 'Performance', icon: 'Gauge' },
    ],
  }),
  nba: Object.freeze({
    id: 'nba',
    label: 'NBA',
    enabled: true,
    primaryViews: [
      { id: 'signals', label: 'Signals', icon: 'Zap', desc: 'First basket board' },
      { id: 'matchups', label: 'Jump Balls', icon: 'Activity', desc: 'Tip-off & starting 5s' },
      { id: 'bet-lab', label: 'Bet Lab', icon: 'Beaker', desc: 'First basket parlays' },
    ],
    mobileViews: [
      { id: 'signals', label: 'Signals', icon: 'Zap' },
      { id: 'matchups', label: 'Jump Balls', icon: 'Activity' },
      { id: 'bet-lab', label: 'Bet Lab', icon: 'Beaker' },
    ],
  }),
})

// Honor the `enabled` flag (defaults to enabled when not set) and always fall
// back to the MLB surface — the default UI — never to a disabled sport.
export const sportUi = (sport) => {
  const ui = SPORT_UI[sport]
  if (ui && ui.enabled !== false) return ui
  return SPORT_UI.mlb
}
