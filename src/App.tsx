import AdmissionPage from "./pages/AdmissionPage";
import AdminPage from "./pages/AdminPage";
import ContactPage from "./pages/ContactPage";
import HomePage from "./pages/HomePage";
import InstitutionsPage from "./pages/InstitutionsPage";
import NewsPage from "./pages/NewsPage";
import ProfilePage from "./pages/ProfilePage";
import VirtualTourPage from "./pages/VirtualTourPage";
import Footer from "./components/layout/Footer";
import Header from "./components/layout/Header";
import SiteModal from "./components/SiteModal";

export default function App() {
  return (
    <>
      <Header />
      <main className="flex-grow">
        <HomePage />
        <ProfilePage />
        <InstitutionsPage />
        <VirtualTourPage />
        <NewsPage />
        <AdmissionPage />
        <ContactPage />
        <AdminPage />
      </main>
      <Footer />
      <SiteModal />
    </>
  );
}
