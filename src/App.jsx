import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Projects from './components/Projects'
import Skills from './components/Skills'
import Contact from './components/Contact'
import StarField from './components/StarField'
import ShootingStar from './components/ShootingStar'

function App() {
  return (
    <>
      <StarField />
      <ShootingStar />
      <Navbar />
      <Hero />
      <About />
      <Projects />
      <Skills />
      <Contact />
    </>
  )
}

export default App
