import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DecksPage } from "./pages/DecksPage";
import { DeckPage } from "./pages/DeckPage";
import { StudyPage } from "./pages/StudyPage";
import { CardsPage } from "./pages/CardsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { QuizPage } from "./pages/QuizPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DecksPage />} />
          <Route path="decks/:deckId" element={<DeckPage />} />
          <Route path="study" element={<StudyPage />} />
          <Route path="cards" element={<CardsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="quiz/:deckId" element={<QuizPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
