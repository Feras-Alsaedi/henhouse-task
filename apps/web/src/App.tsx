import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout";
import { ApplicationFormPage } from "./pages/ApplicationFormPage";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { CandidateDetailPage } from "./pages/CandidateDetailPage";
import { CandidateFormPage } from "./pages/CandidateFormPage";
import { CandidatesPage } from "./pages/CandidatesPage";
import { DashboardPage } from "./pages/DashboardPage";

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="candidates/new" element={<CandidateFormPage />} />
        <Route path="candidates/:id" element={<CandidateDetailPage />} />
        <Route path="candidates/:id/edit" element={<CandidateFormPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route
          path="applications/new"
          element={<ApplicationFormPage mode="create" />}
        />
        <Route
          path="applications/:id"
          element={<ApplicationFormPage mode="edit" />}
        />
      </Route>
    </Routes>
  );
}
