import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        
        <div className="mb-12 text-center">
          <h1 className="text-5xl font-bold tracking-tight">
            PDF Tools
          </h1>

          <p className="mt-4 text-lg text-zinc-400">
            Herramientas sencillas para trabajar con tus archivos PDF
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          <Link
            href="/combinar"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              📎
            </div>

            <h2 className="text-xl font-semibold">
              Combinar PDF
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Une varios archivos PDF en uno solo.
            </p>
          </Link>


          <Link
            href="/dividir"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              ✂️
            </div>

            <h2 className="text-xl font-semibold">
              Dividir PDF
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Divide un PDF en varios archivos.
            </p>
          </Link>

          <Link
            href="/eliminar"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              🗑️
            </div>

            <h2 className="text-xl font-semibold">
              Eliminar páginas
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Elimina páginas que no necesites.
            </p>
          </Link>

          <Link
            href="/rotar"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              🔄
            </div>

            <h2 className="text-xl font-semibold">
              Rotar páginas
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Gira las páginas de tu PDF.
            </p>
          </Link>


          <Link
            href="/ordenar"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              ↕️
            </div>

            <h2 className="text-xl font-semibold">
              Ordenar páginas
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Cambia el orden de las páginas.
            </p>
          </Link>

          <Link
          href="/extraer"
            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            <div className="mb-4 text-4xl">
              📤
            </div>

            <h2 className="text-xl font-semibold">
              Extraer páginas
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Extrae páginas específicas de un PDF.
            </p>
          </Link>
           
        </div>
      </div>
    </main>
  );
}


function ToolCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="relative rounded-2xl border border-zinc-800 bg-zinc-900 p-6 opacity-70">
      <div className="mb-4 text-4xl">
        {icon}
      </div>

      <h2 className="text-xl font-semibold">
        {title}
      </h2>

      <p className="mt-2 text-sm text-zinc-400">
        {description}
      </p>

      <span className="absolute right-4 top-4 rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400">
        Próximamente
      </span>
    </div>
  );
}