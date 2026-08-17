"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type Device = "iOS" | "android" | "desktop";

type TutorialStep = {
  number: string;
  title: string;
  description: string;
  image?: string;
};

const tutorials: Record<Device, TutorialStep[]> = {
  iOS: [
    {
      number: "01",
      title: "Selecciona Combinar PDF",
      description:
        "Desde la página principal de PDF Tools, selecciona la opción Combinar PDF.",
      image: "/tutorial/iOS/paso-1.png",
    },
    {
      number: "02",
      title: "Selecciona tus archivos PDF",
      description:
        "Selecciona los archivos PDF que quieres combinar desde tu iOS.",
      image: "/tutorial/iOS/paso-2.png",
    },
    {
      number: "03",
      title: "Pulsa Combinar PDF",
      description:
        "Cuando hayas seleccionado tus archivos, pulsa el botón Combinar PDF.",
      image: "/tutorial/iOS/paso-3.png",
    },
    {
      number: "04",
      title: "Abre las opciones",
      description:
        "Cuando termine el proceso, pulsa los tres puntos suspensivos que aparecen abajo a la derecha.",
      image: "/tutorial/iOS/paso-4.png",
    },
    {
      number: "05",
      title: "Pulsa Compartir",
      description:
        "En el menú que aparece, selecciona la opción Compartir.",
      image: "/tutorial/iOS/paso-5.png",
    },
    {
      number: "06",
      title: "Pulsa Ver más",
      description:
        "Si no aparece directamente la opción que necesitas, pulsa Ver más.",
      image: "/tutorial/iOS/paso-6.png",
    },
    {
      number: "07",
      title: "Selecciona Guardar en Archivos",
      description:
        "Selecciona Guardar en Archivos para guardar el PDF en tu iOS.",
      image: "/tutorial/iOS/paso-7.png",
    },
    {
      number: "08",
      title: "Elige dónde guardar el PDF",
      description:
        "Selecciona la carpeta o ubicación donde quieres guardar el archivo y pulsa Guardar.",
      image: "/tutorial/iOS/paso-8.png",
    },
    {
      number: "09",
      title: "Verifica que se haya guardado",
      description:
        "Abre la aplicación Archivos y verifica que el PDF aparezca en la ubicación que seleccionaste.",
      image: "/tutorial/iOS/paso-9.png",
    },
  ],

  android: [
    {
      number: "01",
      title: "Selecciona Combinar PDF",
      description:
        "Desde la página principal de PDF Tools, selecciona la opción Combinar PDF.",
        image: "/tutorial/Android/paso-1.png",
       
    },
    {
      number: "02",
      title: "Selecciona tus archivos",
      description:
        "Elige los archivos PDF desde tu dispositivo Android.",
        image: "/tutorial/Android/paso-2.png",
    },
    {
      number: "03",
      title: "Genera tu PDF",
      description:
        "Pulsa el botón correspondiente para procesar tus archivos.",
        image: "/tutorial/Android/paso-3.png",
    },
  ],

  desktop: [
    {
      number: "01",
      title: "Selecciona Combinar PDF",
      description:
        "Desde la página principal de PDF Tools, selecciona la opción Combinar PDF.",
        image: "/tutorial/desktop/paso-1.png",
    },
    {
      number: "02",
      title: "Selecciona tus archivos",
      description:
        "Busca y selecciona los archivos PDF desde tu computadora.",
         image: "/tutorial/desktop/paso-2.png",
    },
    {
      number: "03",
      title: "Genera tu PDF",
      description:
        "Pulsa el botón correspondiente para procesar tus archivos.",
         image: "/tutorial/desktop/paso-3.png",
    },
  ],
};

const deviceInfo = {
  iOS: {
    icon: "/iOS.png",
    name: "iOS",
    title: "Cómo guardar tu PDF en iOS",
    description:
      "Sigue estos pasos para descargar y guardar correctamente tu PDF utilizando tu iOS.",
  },

  android: {
    icon: "/android.png",
    name: "Android",
    title: "Cómo guardar tu PDF en Android",
    description:
      "Aprende cómo descargar y guardar tus archivos PDF desde un teléfono Android.",
  },

  desktop: {
    icon: "/laptop.png",
    name: "Laptop / PC",
    title: "Cómo guardar tu PDF en tu computadora",
    description:
      "Aprende cómo descargar y guardar tus archivos PDF desde una laptop o computadora.",
  },
};

export default function Home() {
  const [device, setDevice] = useState<Device>("iOS");

  const currentInfo = deviceInfo[device];
  const currentTutorial = tutorials[device];

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">

        {/* HEADER */}
        <header className="mb-14 text-center">

          <div className="mb-5 inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm text-zinc-400">
            📄 Herramientas PDF gratuitas
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            PDF Tools
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
            Herramientas sencillas para trabajar con tus archivos PDF.
            Combina, divide, elimina, ordena, rota y extrae páginas.
          </p>

        </header>

        {/* HERRAMIENTAS */}
        <section>

          <div className="mb-7">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Herramientas
            </h2>

            <p className="mt-2 text-sm text-zinc-500 sm:text-base">
              Selecciona una herramienta para comenzar.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            <ToolLink
              href="/combinar"
              icon="📎"
              title="Combinar PDF"
              description="Une variOS archivos PDF en uno solo."
            />

            <ToolLink
              href="/dividir"
              icon="✂️"
              title="Dividir PDF"
              description="Divide un PDF en variOS archivos."
            />

            <ToolLink
              href="/eliminar"
              icon="🗑️"
              title="Eliminar páginas"
              description="Elimina páginas que no necesites."
            />

            <ToolLink
              href="/rotar"
              icon="🔄"
              title="Rotar páginas"
              description="Gira las páginas de tu PDF."
            />

            <ToolLink
              href="/ordenar"
              icon="↕️"
              title="Ordenar páginas"
              description="Cambia el orden de las páginas."
            />

            <ToolLink
              href="/extraer"
              icon="📤"
              title="Extraer páginas"
              description="Extrae páginas específicas de un PDF."
            />

          </div>

        </section>

        {/* SEPARADOR */}
        <div className="my-20 h-px bg-zinc-800" />

        {/* TUTORIAL */}
        <section id="tutorial">

          {/* TITULO */}
          <div className="mx-auto max-w-3xl text-center">

            <div className="mb-5 flex justify-center">
              <Image
                src="/pdf.png"
                alt="PDF"
                width={80}
                height={80}
                className="h-20 w-20 object-contain"
              />
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              ¿Cómo descargar tu PDF?
            </h2>

            <p className="mt-4 text-base leading-7 text-zinc-400 sm:text-lg">
              Selecciona el dispositivo que estás utilizando y sigue la guía
              paso a paso.
            </p>

          </div>

          {/* SELECTOR DE DISPOSITIVO */}
          <div className="mx-auto mt-10 max-w-3xl">

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-1.5">

              <DeviceButton
                active={device === "iOS"}
                icon="/iOS.png"
                title="iOS"
                onClick={() => setDevice("iOS")}
              />

              <DeviceButton
                active={device === "android"}
                icon="/android.png"
                title="Android"
                onClick={() => setDevice("android")}
              />

              <DeviceButton
                active={device === "desktop"}
                icon="/laptop.png"
                title="Laptop / PC"
                onClick={() => setDevice("desktop")}
              />

            </div>

          </div>

          {/* INFORMACIÓN DEL DISPOSITIVO */}
          <div className="mx-auto mt-12 max-w-3xl">

            <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-7 text-center sm:p-10">

              <div className="mb-5 flex justify-center">

                <Image
                  src={currentInfo.icon}
                  alt={currentInfo.name}
                  width={64}
                  height={64}
                  className="h-16 w-16 object-contain"
                />

              </div>

              <h3 className="text-2xl font-bold sm:text-3xl">
                {currentInfo.title}
              </h3>

              <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-zinc-400 sm:text-base">
                {currentInfo.description}
              </p>

            </div>

          </div>

          {/* PASOS */}
          <div className="mx-auto mt-10 max-w-4xl space-y-4">

            {currentTutorial.map((step) => (
              <TutorialCard
                key={`${device}-${step.number}`}
                step={step}
              />
            ))}

          </div>

          

        </section>

        {/* CTA */}
        <section className="mt-20">

          <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center sm:p-12">

            <div className="mb-4 flex justify-center">
              <Image
                src="/pdf.png"
                alt="PDF"
                width={50}
                height={50}
                className="h-12 w-12 object-contain"
              />
            </div>

            <h2 className="text-2xl font-bold sm:text-3xl">
              ¿Necesitas trabajar con otro PDF?
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base">
              Utiliza cualquiera de nuestras herramientas gratuitas para
              trabajar con tus archivos PDF.
            </p>

            <Link
              href="/"
              className="mt-6 inline-flex rounded-xl bg-white px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Ver herramientas
            </Link>

          </div>

        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-zinc-800 pt-8 text-center">

          <p className="text-sm text-zinc-500">
            PDF Tools
          </p>

          <p className="mt-1 text-xs text-zinc-600">
            Herramientas sencillas para trabajar con tus archivos PDF.
          </p>

        </footer>

      </div>
    </main>
  );
}


/* =========================================================
   TARJETA DE HERRAMIENTA
========================================================= */

function ToolLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition duration-200 hover:-translate-y-1 hover:border-zinc-600 hover:bg-zinc-800"
    >

      <div className="mb-4 text-4xl transition-transform duration-200 group-hover:scale-110">
        {icon}
      </div>

      <h2 className="text-xl font-semibold">
        {title}
      </h2>

      <p className="mt-2 text-sm leading-6 text-zinc-400">
        {description}
      </p>

      <div className="mt-5 text-sm font-medium text-zinc-500 transition group-hover:text-white">
        Abrir herramienta →
      </div>

    </Link>
  );
}


/* =========================================================
   BOTÓN DISPOSITIVO
========================================================= */

function DeviceButton({
  active,
  icon,
  title,
  onClick,
}: {
  active: boolean;
  icon: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-w-0 items-center justify-center gap-2 rounded-xl border px-3 py-3 transition sm:gap-3 sm:px-5 ${
        active
          ? "border-white bg-white text-black"
          : "border-transparent bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800"
      }`}
    >

      <Image
        src={icon}
        alt=""
        width={24}
        height={24}
        className="h-6 w-6 shrink-0 object-contain"
      />

      <span className="truncate text-sm font-medium sm:text-base">
        {title}
      </span>

    </button>
  );
}


/* =========================================================
   TARJETA DEL TUTORIAL
========================================================= */

 function TutorialCard({
  step,
}: {
  step: TutorialStep;
}) {
  const [showImage, setShowImage] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <>
      <article
        className={`overflow-hidden rounded-2xl border transition ${
          showImage
            ? "border-zinc-700 bg-zinc-900"
            : "border-zinc-800 bg-zinc-900/80"
        }`}
      >
        {/* INSTRUCCIÓN */}
        <div className="p-5 sm:p-6">

          <div className="flex items-center gap-4">

            {/* NUMERO */}
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-bold text-zinc-950">
              {step.number}
            </div>

            {/* TEXTO */}
            <div className="min-w-0 flex-1">

              <h3 className="text-base font-semibold sm:text-lg">
                {step.title}
              </h3>

              <p className="mt-1 text-sm leading-6 text-zinc-400">
                {step.description}
              </p>

            </div>

          </div>

          {/* BOTÓN IMAGEN */}
          {step.image && (
            <button
              type="button"
              onClick={() => setShowImage(!showImage)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-700 hover:text-white"
            >
              {showImage ? (
                <>
                  <span>⌃</span>
                  Ocultar imagen
                </>
              ) : (
                <>
                  
                  Ver imagen
                </>
              )}
            </button>
          )}

        </div>

        {/* IMAGEN DESPLEGABLE */}
        {showImage && step.image && (
          <div className="border-t border-zinc-800 bg-zinc-950 p-5 sm:p-8">

            <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="group block w-full cursor-zoom-in"
              >
                <Image
                  src={step.image}
                  alt={step.title}
                  width={1000}
                  height={2000}
                  className="h-auto max-h-[1000px] w-full object-contain transition duration-300 group-hover:scale-[1.01]"
                />

                <div className="border-t border-zinc-800 bg-zinc-900 px-4 py-3 text-center text-xs text-zinc-500 transition group-hover:text-zinc-300">
                  🔍 Pulsa la imagen para ampliarla
                </div>
              </button>

            </div>

          </div>
        )}
      </article>

      {/* VISOR DE IMAGEN EN LA MISMA PÁGINA */}
      {fullscreen && step.image && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setFullscreen(false)}
        >

          {/* BOTÓN CERRAR */}
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="absolute right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/90 text-xl text-white transition hover:bg-zinc-800"
            aria-label="Cerrar imagen"
          >
            ✕
          </button>

          {/* IMAGEN GRANDE */}
          <div
            className="relative flex max-h-[95vh] max-w-[95vw] items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={step.image}
              alt={step.title}
              width={1400}
              height={2800}
              className="max-h-[92vh] w-auto max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          </div>

        </div>
      )}
    </>
  );
}