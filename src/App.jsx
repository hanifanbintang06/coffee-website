import Hero from './components/Hero'

function App() {
  return (
    <>
      <Hero />

      <section id="about" className="flex min-h-dvh items-center justify-center bg-white p-8">
        <div className="max-w-xl text-center">
          <h2 className="text-4xl font-bold">Tentang Kami</h2>
          <p className="mt-4 text-neutral-600">
            Isi section berikutnya di sini.
          </p>
        </div>
      </section>
    </>
  )
}

export default App