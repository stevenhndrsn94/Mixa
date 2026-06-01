import Navbar from '../components/Navbar.jsx';
import Hero from '../components/Hero.jsx';
import Story from '../components/Story.jsx';
import Schedule from '../components/Schedule.jsx';
import Travel from '../components/Travel.jsx';
import Rsvp from '../components/Rsvp.jsx';
import Registry from '../components/Registry.jsx';
import Gallery from '../components/Gallery.jsx';
import Footer from '../components/Footer.jsx';

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Story />
        <Schedule />
        <Travel />
        <Rsvp />
        <Registry />
        <Gallery />
      </main>
      <Footer />
    </>
  );
}
