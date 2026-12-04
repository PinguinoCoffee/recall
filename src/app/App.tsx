import { HashRouter, Navigate, Route, Routes } from 'react-router'

import { Shell } from './Shell'
import { DeckPage } from './pages/Deck'
import { Library } from './pages/Library'
import { Settings } from './pages/Settings'
import { Stats } from './pages/Stats'
import { StudyRoute } from './pages/Study'

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Library />} />
          <Route path="deck/:id" element={<DeckPage />} />
          <Route path="stats" element={<Stats />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="deck/:id/study/:mode" element={<StudyRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
