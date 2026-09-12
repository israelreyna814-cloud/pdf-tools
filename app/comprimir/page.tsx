"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";

type CompressionLevel = "low" | "medium" | "high" | "extreme";

const compressionOptions = {
  low: {
    name: "Baja",
    icon: "🟢",
    description: "Mejor calidad",
    quality: 0.85,
    scale: 1,
  },
  medium: {
    name: "Media",
    icon: "🔵",
    description: "Equilibrada",
    quality: 0.65,
    scale: 0.85,
  },
  high: {
    name: "Alta",
    icon: "🟠",
    description: "Mayor reducción",
    quality: 0.45,
    scale: 0.7,
  },
  extreme: {
    name: "Extrema",
    icon: "🔴",
    description: "Máxima reducción",
    quality: 0.25,
    scale: 0.55,
  },
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function renderPageToJpeg(
  page: any,
  scale: number,
  quality: number
): Promise<Uint8Array> {
  const viewport = page.getViewport({ scale: 1 });

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No se pudo crear el canvas.");
  }

  canvas.width = Math.max(1, Math.floor(viewport.width * scale));
  canvas.height = Math.max(1, Math.floor(viewport.height * scale));

  const renderViewport = page.getViewport({
    scale:
      (canvas.width / viewport.width + canvas.height / viewport.height) / 2,
  });

  await page.render({
    canvasContext: context,
    viewport: renderViewport,
  }).promise;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });

  if (!blob) {
    throw new Error("No se pudo convertir la página a JPEG.");
  }

  return new Uint8Array(await blob.arrayBuffer());
}

export default function ComprimirPage() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] =
    useState<CompressionLevel>("medium");

  const [result, setResult] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const selectFile = (selectedFile: File) => {
    if (selectedFile.type !== "application/pdf") {
      alert("Selecciona un archivo PDF.");
      return;
    }

    setFile(selectedFile);
    setResult(null);
    setResultSize(null);
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = e.target.files?.[0];

    if (selected) {
      selectFile(selected);
    }

    e.target.value = "";
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    setDragActive(false);

    const dropped = e.dataTransfer.files?.[0];

    if (dropped) {
      selectFile(dropped);
    }
  };

  const compressPDF = async () => {
    if (!file) return;

    try {
      setLoading(true);
      setResult(null);
      setResultSize(null);

      /*
       * pdfjs-dist se importa dinámicamente para evitar
       * problemas de SSR con Next.js.
       */
      const pdfjsLib = await import("pdfjs-dist");

      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "/pdf.worker.min.mjs";

      const data = new Uint8Array(
        await file.arrayBuffer()
      );

      const sourcePdf =
        await pdfjsLib.getDocument({
          data,
        }).promise;

      const settings = compressionOptions[level];

      const newPdf = await PDFDocument.create();

      for (let pageNumber = 1; pageNumber <= sourcePdf.numPages; pageNumber++) {
        const page = await sourcePdf.getPage(pageNumber);

        const imageBytes = await renderPageToJpeg(
          page,
          settings.scale,
          settings.quality
        );

        const image = await newPdf.embedJpg(
          imageBytes
        );

        const originalViewport =
          page.getViewport({ scale: 1 });

        const newPage = newPdf.addPage([
          originalViewport.width,
          originalViewport.height,
        ]);

        newPage.drawImage(image, {
          x: 0,
          y: 0,
          width: originalViewport.width,
          height: originalViewport.height,
        });

        page.cleanup();
      }

      const compressed = await newPdf.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });

      const buffer = new ArrayBuffer(
        compressed.byteLength
      );

      new Uint8Array(buffer).set(compressed);

      setResult(compressed);
      setResultSize(buffer.byteLength);
    } catch (error) {
      console.error(error);

      alert(
        "No se pudo comprimir el PDF. Verifica que el archivo sea válido."
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!result) return;

    const buffer = new ArrayBuffer(
      result.byteLength
    );

    new Uint8Array(buffer).set(result);

    const blob = new Blob([buffer], {
      type: "application/pdf",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "pdf-comprimido.pdf";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const removeFile = () => {
    setFile(null);
    setResult(null);
    setResultSize(null);
  };

  const reduction =
    file && resultSize !== null
      ? Math.max(
          0,
          ((file.size - resultSize) /
            file.size) *
            100
        )
      : 0;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}
        <div className="mb-8">
          <button
            onClick={() => window.history.back()}
            className="mb-6 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
          >
            <span className="text-lg">←</span>
            Volver
          </button>

          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-2xl">
              🗜️
            </div>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Comprimir PDF
              </h1>

              <p className="mt-1 text-sm text-zinc-400">
                Reduce el tamaño de tus archivos PDF.
              </p>
            </div>
          </div>
        </div>

        {!file ? (
          <>
            {/* DROPZONE */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() =>
                setDragActive(false)
              }
              onDrop={handleDrop}
              className={`rounded-3xl border-2 border-dashed p-8 transition sm:p-12 ${
                dragActive
                  ? "border-white bg-zinc-900"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex flex-col items-center text-center">

                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800 text-3xl">
                  📄
                </div>

                <h2 className="text-lg font-semibold">
                  Selecciona un PDF
                </h2>

                <p className="mt-2 max-w-md text-sm text-zinc-500">
                  Arrastra tu PDF aquí o selecciónalo
                  desde tu dispositivo.
                </p>

                <label className="mt-6 cursor-pointer rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200">
                  Seleccionar PDF

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <p className="mt-4 text-xs text-zinc-600">
                  El archivo se procesa directamente
                  en tu navegador.
                </p>
              </div>
            </div>

            {/* INFO */}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="mb-3 text-2xl">🔒</div>

                <h3 className="font-semibold">
                  Privado
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  El PDF no se sube a un servidor.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="mb-3 text-2xl">⚡</div>

                <h3 className="font-semibold">
                  Rápido
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  El procesamiento ocurre en tu navegador.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="mb-3 text-2xl">🖥️</div>

                <h3 className="font-semibold">
                  Sin servidor
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  No necesitas enviar tus documentos a Internet.
                </p>
              </div>

            </div>
          </>
        ) : (
          <>
            {/* FILE */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex min-w-0 items-center gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-2xl">
                    📄
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {file.name}
                    </p>

                    <p className="mt-1 text-sm text-zinc-500">
                      {formatSize(file.size)}
                    </p>
                  </div>

                </div>

                <button
                  onClick={removeFile}
                  className="rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                >
                  Eliminar
                </button>

              </div>
            </div>

            {/* LEVELS */}
            <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

              <h2 className="text-lg font-semibold">
                Nivel de compresión
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                A mayor compresión, menor tamaño y menor calidad.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                {(
                  Object.entries(
                    compressionOptions
                  ) as [
                    CompressionLevel,
                    (typeof compressionOptions)[CompressionLevel]
                  ][]
                ).map(([key, option]) => {

                  const selected =
                    level === key;

                  return (
                    <button
                      key={key}
                      onClick={() => {
                        setLevel(key);
                        setResult(null);
                        setResultSize(null);
                      }}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-white bg-zinc-800"
                          : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                      }`}
                    >

                      <div className="flex items-start justify-between">

                        <div>

                          <div className="flex items-center gap-2">
                            <span>
                              {option.icon}
                            </span>

                            <span className="font-semibold">
                              {option.name}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-zinc-500">
                            {option.description}
                          </p>

                        </div>

                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? "border-white bg-white"
                              : "border-zinc-700"
                          }`}
                        >
                          {selected && (
                            <div className="h-2 w-2 rounded-full bg-black" />
                          )}
                        </div>

                      </div>

                    </button>
                  );
                })}

              </div>
            </div>

            {/* BUTTON */}
            <button
              onClick={compressPDF}
              disabled={loading}
              className="mt-6 w-full rounded-2xl bg-white px-6 py-4 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Comprimiendo PDF..."
                : "Comprimir PDF"}
            </button>

            {/* RESULT */}
            {result && resultSize !== null && (
              <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

                <div className="mb-6 flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-xl">
                    ✓
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      Compresión completada
                    </h2>

                    <p className="text-sm text-zinc-500">
                      El PDF ya está listo.
                    </p>
                  </div>

                </div>

                <div className="grid gap-3 sm:grid-cols-3">

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Original
                    </p>

                    <p className="mt-1 text-lg font-semibold">
                      {formatSize(file.size)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Comprimido
                    </p>

                    <p className="mt-1 text-lg font-semibold">
                      {formatSize(resultSize)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Reducción real
                    </p>

                    <p className="mt-1 text-lg font-semibold text-green-400">
                      {reduction.toFixed(1)}%
                    </p>
                  </div>

                </div>

                <button
                  onClick={downloadPDF}
                  className="mt-5 w-full rounded-2xl bg-white px-6 py-4 font-semibold text-black transition hover:bg-zinc-200"
                >
                  Descargar PDF comprimido
                </button>

              </div>
            )}

            {/* INFO */}
            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">

              <div className="flex gap-3">

                <span className="text-lg">
                  ℹ️
                </span>

                <div>
                  <p className="text-sm font-medium text-zinc-300">
                    Compresión real
                  </p>

                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    Este método reconstruye cada página como
                    imagen JPEG con diferentes niveles de calidad
                    y resolución. El tamaño final mostrado es el
                    tamaño real del archivo generado.
                  </p>
                </div>

              </div>

            </div>

          </>
        )}
      </div>
    </main>
  );
}