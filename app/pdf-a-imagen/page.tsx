"use client";

import { useState } from "react";
import JSZip from "jszip";

type ImageFormat = "png" | "jpg";

export default function PdfAImagenPage() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<ImageFormat>("jpg");
  const [quality, setQuality] = useState(0.9);
  const [scale, setScale] = useState(1.5);

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [imageCount, setImageCount] = useState(0);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);

  const [dragActive, setDragActive] = useState(false);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const selectFile = (selectedFile: File) => {
    if (selectedFile.type !== "application/pdf") {
      alert("Selecciona un archivo PDF.");
      return;
    }

    setFile(selectedFile);
    setZipBlob(null);
    setImageCount(0);
    setProgress(0);
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) {
      selectFile(selectedFile);
    }

    e.target.value = "";
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    setDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];

    if (droppedFile) {
      selectFile(droppedFile);
    }
  };

  const convertPDF = async () => {
    if (!file) return;

    try {
      setLoading(true);
      setProgress(0);
      setZipBlob(null);
      setImageCount(0);

      // Importación dinámica para evitar problemas de SSR
      const pdfjsLib = await import("pdfjs-dist");

      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "/pdf.worker.min.mjs";

      const arrayBuffer = await file.arrayBuffer();

      const pdf = await pdfjsLib
        .getDocument({
          data: new Uint8Array(arrayBuffer),
        })
        .promise;

      const zip = new JSZip();

      for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
      ) {
        const page = await pdf.getPage(pageNumber);

        const viewport = page.getViewport({
          scale,
        });

        const canvas = document.createElement("canvas");

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error(
            "No se pudo crear el canvas."
          );
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        // Fondo blanco para JPG
        if (format === "jpg") {
          context.fillStyle = "#ffffff";
          context.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
          );
        }

        await page.render({
        canvas,
        canvasContext: context,
        viewport,
        }).promise;

        const mimeType =
          format === "png"
            ? "image/png"
            : "image/jpeg";

        const blob = await new Promise<Blob | null>(
          (resolve) => {
            canvas.toBlob(
              resolve,
              mimeType,
              format === "jpg"
                ? quality
                : undefined
            );
          }
        );

        if (!blob) {
          throw new Error(
            `No se pudo convertir la página ${pageNumber}.`
          );
        }

        const extension =
          format === "png" ? "png" : "jpg";

        const fileName = `pagina-${String(
          pageNumber
        ).padStart(2, "0")}.${extension}`;

        zip.file(
          fileName,
          await blob.arrayBuffer()
        );

        setImageCount(pageNumber);

        setProgress(
          Math.round(
            (pageNumber / pdf.numPages) * 100
          )
        );

        page.cleanup();

        // Liberar memoria del canvas
        canvas.width = 1;
        canvas.height = 1;
      }

      const finalZip = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: {
          level: 6,
        },
      });

      setZipBlob(finalZip);
    } catch (error) {
      console.error(
        "Error convirtiendo PDF:",
        error
      );

      alert(
        "No se pudo convertir el PDF. Verifica que el archivo sea válido."
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadImages = () => {
    if (!zipBlob) return;

    const url = URL.createObjectURL(zipBlob);

    const link = document.createElement("a");

    link.href = url;

    link.download = `imagenes-${file
      ?.name.replace(/\.pdf$/i, "")
      .replace(/[^\w\-]+/g, "-")}.zip`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const removeFile = () => {
    setFile(null);
    setZipBlob(null);
    setImageCount(0);
    setProgress(0);
  };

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
              🖼️
            </div>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                PDF a imagen
              </h1>

              <p className="mt-1 text-sm text-zinc-400">
                Convierte cada página de un PDF en una imagen.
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
              onDragLeave={() => {
                setDragActive(false);
              }}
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
                  Arrastra tu PDF aquí o selecciónalo desde tu dispositivo.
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
                  El archivo se procesa directamente en tu navegador.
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

            {/* FORMAT */}
            <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

              <h2 className="text-lg font-semibold">
                Formato de imagen
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Selecciona el formato en el que quieres convertir las páginas.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">

                {/* JPG */}
                <button
                  onClick={() => setFormat("jpg")}
                  className={`rounded-2xl border p-5 text-left transition ${
                    format === "jpg"
                      ? "border-white bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between">

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl">
                          🟠
                        </span>

                        <span className="font-semibold">
                          JPG
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-zinc-500">
                        Menor tamaño de archivo. Ideal para documentos y fotografías.
                      </p>
                    </div>

                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        format === "jpg"
                          ? "border-white bg-white"
                          : "border-zinc-700"
                      }`}
                    >
                      {format === "jpg" && (
                        <div className="h-2 w-2 rounded-full bg-black" />
                      )}
                    </div>

                  </div>
                </button>

                {/* PNG */}
                <button
                  onClick={() => setFormat("png")}
                  className={`rounded-2xl border p-5 text-left transition ${
                    format === "png"
                      ? "border-white bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between">

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl">
                          🟣
                        </span>

                        <span className="font-semibold">
                          PNG
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-zinc-500">
                        Mayor calidad y texto más definido. Archivos más pesados.
                      </p>
                    </div>

                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        format === "png"
                          ? "border-white bg-white"
                          : "border-zinc-700"
                      }`}
                    >
                      {format === "png" && (
                        <div className="h-2 w-2 rounded-full bg-black" />
                      )}
                    </div>

                  </div>
                </button>

              </div>

              {/* JPG QUALITY */}
              {format === "jpg" && (
                <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5">

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        Calidad JPG
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Mayor calidad produce imágenes más pesadas.
                      </p>
                    </div>

                    <span className="rounded-lg bg-zinc-800 px-3 py-1 text-sm font-semibold">
                      {Math.round(quality * 100)}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min="0.4"
                    max="1"
                    step="0.05"
                    value={quality}
                    onChange={(e) =>
                      setQuality(
                        Number(e.target.value)
                      )
                    }
                    className="mt-5 w-full"
                  />

                  <div className="mt-2 flex justify-between text-xs text-zinc-600">
                    <span>Menor tamaño</span>
                    <span>Mayor calidad</span>
                  </div>

                </div>
              )}

            </div>

            {/* RESOLUTION */}
            <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

              <h2 className="text-lg font-semibold">
                Resolución
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Una resolución mayor produce imágenes más grandes y detalladas.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3">

                <button
                  onClick={() => setScale(1)}
                  className={`rounded-xl border p-4 transition ${
                    scale === 1
                      ? "border-white bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-semibold">
                    Normal
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    72 DPI
                  </p>
                </button>

                <button
                  onClick={() => setScale(1.5)}
                  className={`rounded-xl border p-4 transition ${
                    scale === 1.5
                      ? "border-white bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-semibold">
                    Alta
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    108 DPI
                  </p>
                </button>

                <button
                  onClick={() => setScale(2)}
                  className={`rounded-xl border p-4 transition ${
                    scale === 2
                      ? "border-white bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/40 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-semibold">
                    Muy alta
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    144 DPI
                  </p>
                </button>

              </div>

            </div>

            {/* CONVERT BUTTON */}
            <button
              onClick={convertPDF}
              disabled={loading}
              className="mt-6 w-full rounded-2xl bg-white px-6 py-4 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? `Convirtiendo... ${progress}%`
                : "Convertir PDF a imágenes"}
            </button>

            {/* PROGRESS */}
            {loading && (
              <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">

                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400">
                    Procesando páginas...
                  </span>

                  <span className="font-semibold">
                    {progress}%
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-white transition-all"
                    style={{
                      width: `${progress}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-xs text-zinc-600">
                  Página {imageCount}
                </p>

              </div>
            )}

            {/* RESULT */}
            {zipBlob && !loading && (
              <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-xl">
                    ✓
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      Conversión completada
                    </h2>

                    <p className="text-sm text-zinc-500">
                      {imageCount}{" "}
                      {imageCount === 1
                        ? "página convertida"
                        : "páginas convertidas"}
                    </p>
                  </div>

                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Formato
                    </p>

                    <p className="mt-1 text-lg font-semibold uppercase">
                      {format}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Imágenes
                    </p>

                    <p className="mt-1 text-lg font-semibold">
                      {imageCount}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
                    <p className="text-xs text-zinc-500">
                      Archivo
                    </p>

                    <p className="mt-1 text-lg font-semibold">
                      {formatSize(zipBlob.size)}
                    </p>
                  </div>

                </div>

                <button
                  onClick={downloadImages}
                  className="mt-5 w-full rounded-2xl bg-white px-6 py-4 font-semibold text-black transition hover:bg-zinc-200"
                >
                  Descargar imágenes (.ZIP)
                </button>

              </div>
            )}

            {/* PRIVACY */}
            <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">

              <div className="flex gap-3">

                <span className="text-lg">
                  🔒
                </span>

                <div>
                  <p className="text-sm font-medium text-zinc-300">
                    Tus archivos permanecen privados
                  </p>

                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    El PDF y las imágenes se procesan directamente
                    en tu navegador. No se envían a un servidor.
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