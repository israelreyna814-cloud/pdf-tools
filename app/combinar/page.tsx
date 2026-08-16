"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

type PdfFile = {
  file: File;
  id: string;
  pageCount: number | null;
};

export default function CombinarPage() {
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [draggingIndex, setDraggingIndex] =
    useState<number | null>(null);

  const [movingIndex, setMovingIndex] =
    useState<number | null>(null);

  const [viewingFile, setViewingFile] =
    useState<File | null>(null);

  const [outputName, setOutputName] =
    useState("pdf-combinado");

  /* =========================================================
     AGREGAR ARCHIVOS
  ========================================================= */

  async function addFiles(newFiles: File[]) {
    setError("");
    setSuccess(false);

    const validFiles: PdfFile[] = [];

    for (const file of newFiles) {
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        setError(`"${file.name}" no es un archivo PDF.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" supera el límite de 50 MB.`);
        continue;
      }

      let pageCount: number | null = null;

      try {
        const pdfjsLib = await import("pdfjs-dist");

        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "/pdf.worker.min.mjs";

        const arrayBuffer = await file.arrayBuffer();

        const pdf = await pdfjsLib
          .getDocument({
            data: arrayBuffer,
          })
          .promise;

        pageCount = pdf.numPages;
      } catch (err) {
        console.error(
          "Error obteniendo páginas:",
          err
        );
      }

      validFiles.push({
        file,
        id:
          `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        pageCount,
      });
    }

    if (validFiles.length > 0) {
      setFiles((prev) => [
        ...prev,
        ...validFiles,
      ]);
    }
  }

  function handleFiles(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    if (!event.target.files) return;

    addFiles(
      Array.from(event.target.files)
    );

    event.target.value = "";
  }

  /* =========================================================
     ELIMINAR
  ========================================================= */

  function removeFile(index: number) {
    setFiles((prev) =>
      prev.filter((_, i) => i !== index)
    );

    setSuccess(false);
  }

  function clearAll() {
    if (files.length === 0) return;

    if (
      !window.confirm(
        "¿Seguro que quieres eliminar todos los archivos?"
      )
    ) {
      return;
    }

    setFiles([]);
    setError("");
    setSuccess(false);
    setProgress(0);
  }

  /* =========================================================
     MOVER
  ========================================================= */

  function moveFile(
    index: number,
    direction: "up" | "down"
  ) {
    const newIndex =
      direction === "up"
        ? index - 1
        : index + 1;

    if (
      newIndex < 0 ||
      newIndex >= files.length
    ) {
      return;
    }

    setMovingIndex(index);

    setTimeout(() => {
      setFiles((prev) => {
        const newFiles = [...prev];

        [
          newFiles[index],
          newFiles[newIndex],
        ] = [
          newFiles[newIndex],
          newFiles[index],
        ];

        return newFiles;
      });

      setMovingIndex(newIndex);

      setTimeout(() => {
        setMovingIndex(null);
      }, 300);
    }, 50);
  }

  /* =========================================================
     DRAG
  ========================================================= */

  function handleDragStart(index: number) {
    setDraggingIndex(index);
  }

  function handleDragOver(
    event: React.DragEvent<HTMLDivElement>,
    index: number
  ) {
    event.preventDefault();

    if (
      draggingIndex === null ||
      draggingIndex === index
    ) {
      return;
    }

    setFiles((prev) => {
      const newFiles = [...prev];

      const dragged =
        newFiles[draggingIndex];

      newFiles.splice(
        draggingIndex,
        1
      );

      newFiles.splice(
        index,
        0,
        dragged
      );

      return newFiles;
    });

    setDraggingIndex(index);
  }

  function handleDragEnd() {
    setDraggingIndex(null);
  }

  /* =========================================================
     COMBINAR
  ========================================================= */

  async function mergePDFs() {
    if (files.length < 2) {
      setError(
        "Selecciona al menos 2 archivos PDF."
      );
      return;
    }

    try {
      setError("");
      setSuccess(false);
      setLoading(true);
      setProgress(0);

      const mergedPDF =
        await PDFDocument.create();

      for (
        let i = 0;
        i < files.length;
        i++
      ) {
        const arrayBuffer =
          await files[i].file.arrayBuffer();

        const pdf =
          await PDFDocument.load(
            arrayBuffer
          );

        const pages =
          await mergedPDF.copyPages(
            pdf,
            pdf.getPageIndices()
          );

        pages.forEach((page) => {
          mergedPDF.addPage(page);
        });

        setProgress(
          Math.round(
            ((i + 1) /
              files.length) *
              100
          )
        );
      }

      const pdfBytes =
        await mergedPDF.save();

      const pdfBuffer =
        new ArrayBuffer(
          pdfBytes.byteLength
        );

      new Uint8Array(
        pdfBuffer
      ).set(pdfBytes);

      const blob =
        new Blob(
          [pdfBuffer],
          {
            type: "application/pdf",
          }
        );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement("a");

      link.href = url;

      const cleanName =
        outputName
          .trim()
          .replace(/[<>:"/\\|?*]/g, "")
          .replace(/\.pdf$/i, "") ||
        "pdf-combinado";

      link.download =
        `${cleanName}.pdf`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      setProgress(100);
      setSuccess(true);

    } catch (err) {
      console.error(err);

      setError(
        "No se pudieron combinar los PDFs. Verifica que los archivos no estén dañados."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =========================================================
     TOTALES
  ========================================================= */

  const totalSize =
    files.reduce(
      (total, item) =>
        total + item.file.size,
      0
    );

  const totalPages =
    files.reduce(
      (total, item) =>
        total + (item.pageCount ?? 0),
      0
    );

  /* =========================================================
     UI
  ========================================================= */

  return (
    <main className="min-h-screen bg-zinc-950 text-white">

      <div className="mx-auto max-w-6xl px-6 py-10">

        {/* VOLVER */}

        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
        >
          <span className="text-xl">
            ←
          </span>

          Volver al inicio
        </Link>

        {/* TITULO */}

        <h1 className="text-4xl font-bold">
          Combinar PDF
        </h1>

        <p className="mt-2 text-zinc-400">
          Une varios archivos PDF en un solo documento.
        </p>
        

        {/* ERROR */}

        {error && (
          <div className="mt-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-red-300">
            ⚠️ {error}
          </div>
        )}

        {/* ÉXITO */}

        {success && (
          <div className="mt-6 rounded-xl border border-green-900/50 bg-green-950/30 p-4 text-green-300">
            ✅ PDF combinado correctamente.
          </div>
        )}

        {/* DROPZONE */}

        <div
          className="mt-10 rounded-3xl border border-dashed border-zinc-700 bg-zinc-900/70 p-12 text-center transition hover:border-zinc-500"
          onDragOver={(event) => {
            event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();

            addFiles(
              Array.from(
                event.dataTransfer.files
              )
            );
          }}
        >

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-zinc-800 text-4xl">
            📄
          </div>

          <h2 className="mt-6 text-2xl font-semibold">
            Arrastra tus PDFs aquí
          </h2>

          <p className="mt-2 text-zinc-500">
            o selecciona los archivos desde tu computadora
          </p>

          <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200">

            ＋ Seleccionar PDFs

            <input
              type="file"
              accept="application/pdf,.pdf"
              multiple
              onChange={handleFiles}
              className="hidden"
            />

          </label>

          <p className="mt-4 text-xs text-zinc-600">
            Máximo 50 MB por archivo
          </p>

        </div>
  <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Nombre del PDF resultante
              </label>

              <div className="flex items-center">

                <input
                  type="text"
                  value={outputName}
                  disabled={loading}
                  onChange={(event) =>
                    setOutputName(
                      event.target.value
                    )
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition focus:border-zinc-400"
                  placeholder="pdf-combinado"
                />

                <span className="ml-3 text-zinc-500">
                  .pdf
                </span>

              </div>

            </div>
        {/* ARCHIVOS */}

        {files.length > 0 && (

          <div className="mt-10">

            {/* CABECERA */}

            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              <div>

                <h2 className="text-xl font-semibold">
                  Archivos seleccionados
                </h2>

                <p className="text-sm text-zinc-500">
                  {files.length} archivos ·{" "}
                  {totalPages} páginas ·{" "}
                  {(
                    totalSize /
                    1024 /
                    1024
                  ).toFixed(2)}{" "}
                  MB
                </p>

              </div>

              <div className="flex gap-2">

                <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-900">

                  ＋ Agregar más

                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFiles}
                    className="hidden"
                  />

                </label>

                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-lg border border-red-950 px-4 py-2 text-sm text-red-400 transition hover:bg-red-950"
                >
                  🗑 Limpiar todo
                </button>

              </div>

            </div>

            {/* LISTA */}

            <div className="space-y-3">

              {files.map(
                (item, index) => (

                  <div
                    key={item.id}
                    draggable
                    onDragStart={() =>
                      handleDragStart(index)
                    }
                    onDragOver={(event) =>
                      handleDragOver(
                        event,
                        index
                      )
                    }
                    onDragEnd={
                      handleDragEnd
                    }
                    style={{
                      transform:
                        movingIndex ===
                        index
                          ? "scale(1.02)"
                          : "scale(1)",
                    }}
                    className={`flex flex-col gap-4 rounded-2xl border bg-zinc-900 p-4 transition-all duration-300 sm:flex-row sm:items-center ${
                      draggingIndex ===
                      index
                        ? "border-white opacity-50"
                        : movingIndex ===
                            index
                          ? "border-zinc-500 bg-zinc-800 shadow-lg"
                          : "border-zinc-800"
                    }`}
                  >

                    {/* HANDLE */}

                    <div className="hidden cursor-grab text-zinc-600 sm:block">
                      ⋮⋮
                    </div>

                    {/* MINIATURA */}

                    <div className="flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-800">

                      <PdfThumbnail
                        file={item.file}
                      />

                    </div>

                    {/* INFORMACION */}

                    <div className="min-w-0 flex-1">

                      <div className="flex items-center gap-3">

                        <div className="min-w-0">

                          <p
                            className="truncate font-medium"
                            title={
                              item.file.name
                            }
                          >
                            {item.file.name}
                          </p>

                          <p className="mt-1 text-sm text-zinc-500">
                            {(
                              item.file.size /
                              1024 /
                              1024
                            ).toFixed(2)}{" "}
                            MB
                          </p>

                          {item.pageCount !== null && (
                            <p className="mt-1 text-sm text-zinc-400">
                              📑{" "}
                              {item.pageCount}{" "}
                              {item.pageCount === 1
                                ? "página"
                                : "páginas"}
                            </p>
                          )}

                        </div>

                      </div>

                    </div>

                    {/* BOTONES */}

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          setViewingFile(
                            item.file
                          )
                        }
                        title="Ver PDF"
                        className="rounded-lg border border-zinc-800 px-3 py-2 text-lg transition hover:bg-zinc-800"
                      >
                        <img
                                src="/eye.png"
                                alt="Ver PDF"
                                className="h-5 w-5"
                            />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          moveFile(
                            index,
                            "up"
                          )
                        }
                        disabled={
                          index === 0
                        }
                        title="Mover arriba"
                        className="rounded-lg border border-zinc-800 px-3 py-2 transition hover:bg-zinc-800 disabled:opacity-20"
                      >
                        ↑
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          moveFile(
                            index,
                            "down"
                          )
                        }
                        disabled={
                          index ===
                          files.length - 1
                        }
                        title="Mover abajo"
                        className="rounded-lg border border-zinc-800 px-3 py-2 transition hover:bg-zinc-800 disabled:opacity-20"
                      >
                        ↓
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          removeFile(
                            index
                          )
                        }
                        title="Eliminar"
                        className="rounded-lg border border-red-950 px-3 py-2 text-red-400 transition hover:bg-red-950"
                      >
                        🗑
                      </button>

                    </div>

                  </div>

                )
              )}

            </div>

            {/* NOMBRE */}

          

            {/* PROGRESO */}

            {loading && (

              <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">

                <div className="mb-3 flex justify-between text-sm">

                  <span className="text-zinc-400">
                    Combinando PDFs...
                  </span>

                  <span>
                    {progress}%
                  </span>

                </div>

                <div className="h-2 overflow-hidden rounded-full bg-zinc-800">

                  <div
                    className="h-full bg-white transition-all duration-300"
                    style={{
                      width:
                        `${progress}%`,
                    }}
                  />

                </div>

              </div>

            )}

            {/* BOTON COMBINAR */}

            <button
              type="button"
              onClick={mergePDFs}
              disabled={
                loading ||
                files.length < 2
              }
              className="mt-6 w-full rounded-2xl bg-white py-4 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
            >

              {loading
                ? `Combinando... ${progress}%`
                : `Combinar ${files.length} PDFs`}

            </button>

          </div>

        )}

      </div>

      {/* VISOR */}

      {viewingFile && (
        <PdfViewer
          file={viewingFile}
          onClose={() =>
            setViewingFile(null)
          }
        />
      )}

    </main>
  );
}

/* =========================================================
   MINIATURA PDF
========================================================= */

function PdfThumbnail({
  file,
}: {
  file: File;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const [error, setError] =
    useState(false);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const pdfjsLib =
          await import("pdfjs-dist");

        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "/pdf.worker.min.mjs";

        const arrayBuffer =
          await file.arrayBuffer();

        const pdf =
          await pdfjsLib
            .getDocument({
              data: arrayBuffer,
            })
            .promise;

        if (cancelled) return;

        const page =
          await pdf.getPage(1);

        const viewport =
          page.getViewport({
            scale: 0.35,
          });

        const canvas =
          canvasRef.current;

        if (!canvas) return;

        const context =
          canvas.getContext("2d");

        if (!context) return;

        canvas.width =
          viewport.width;

        canvas.height =
          viewport.height;

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;

      } catch (err) {
        console.error(
          "Error generando miniatura:",
          err
        );

        if (!cancelled) {
          setError(true);
        }
      }
    }

    render();

    return () => {
      cancelled = true;
    };
  }, [file]);

  if (error) {
    return (
      <div className="text-3xl">
        📄
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="max-h-full max-w-full rounded bg-white"
    />
  );
}

/* =========================================================
   VISOR PDF
========================================================= */

function PdfViewer({
  file,
  onClose,
}: {
  file: File;
  onClose: () => void;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const [pdf, setPdf] =
    useState<any>(null);

  const [currentPage, setCurrentPage] =
    useState(1);

  const [scale, setScale] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(false);

  /* CARGAR */

  useEffect(() => {
    let cancelled = false;

    async function loadPDF() {
      try {
        setLoading(true);
        setError(false);
        setCurrentPage(1);
        setScale(1);

        const pdfjsLib =
          await import("pdfjs-dist");

        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "/pdf.worker.min.mjs";

        const arrayBuffer =
          await file.arrayBuffer();

        const loadedPDF =
          await pdfjsLib
            .getDocument({
              data: arrayBuffer,
            })
            .promise;

        if (cancelled) return;

        setPdf(loadedPDF);

      } catch (err) {
        console.error(
          "Error cargando PDF:",
          err
        );

        if (!cancelled) {
          setError(true);
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPDF();

    return () => {
      cancelled = true;
    };
  }, [file]);

  /* RENDER PAGINA */

  useEffect(() => {
    if (!pdf) return;

    let cancelled = false;

    async function renderPage() {
      try {
        const page =
          await pdf.getPage(
            currentPage
          );

        if (cancelled) return;

        const viewport =
          page.getViewport({
            scale,
          });

        const canvas =
          canvasRef.current;

        if (!canvas) return;

        const context =
          canvas.getContext("2d");

        if (!context) return;

        canvas.width =
          viewport.width;

        canvas.height =
          viewport.height;

        context.clearRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;

      } catch (err) {
        console.error(
          "Error renderizando página:",
          err
        );

        if (!cancelled) {
          setError(true);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
    };
  }, [
    pdf,
    currentPage,
    scale,
  ]);

  /* TECLADO */

  useEffect(() => {
    function handleKeyboard(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        onClose();
      }

      if (
        event.key === "ArrowRight" &&
        pdf
      ) {
        setCurrentPage(
          (page: number) =>
            Math.min(
              pdf.numPages,
              page + 1
            )
        );
      }

      if (
        event.key === "ArrowLeft" &&
        pdf
      ) {
        setCurrentPage(
          (page: number) =>
            Math.max(
              1,
              page - 1
            )
        );
      }

      if (
        event.key === "+" ||
        event.key === "="
      ) {
        setScale(
          (value) =>
            Math.min(
              2,
              value + 0.1
            )
        );
      }

      if (event.key === "-") {
        setScale(
          (value) =>
            Math.max(
              0.5,
              value - 0.1
            )
        );
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyboard
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyboard
      );
    };
  }, [
    pdf,
    onClose,
  ]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">

      {/* HEADER */}

      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-4">

        <div className="min-w-0">

          <h2 className="truncate font-semibold">
            {file.name}
          </h2>

          {pdf && (
            <p className="text-sm text-zinc-500">
              Página{" "}
              {currentPage} de{" "}
              {pdf.numPages}
            </p>
          )}

        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          ✕
        </button>

      </div>

      {/* CONTENIDO */}

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-6">

        {loading && (
          <div className="animate-pulse text-zinc-400">
            Cargando PDF...
          </div>
        )}

        {error && !loading && (
          <div className="rounded-xl bg-red-950/40 p-6 text-red-300">
            No se pudo visualizar este PDF.
          </div>
        )}

        {!loading &&
          !error &&
          pdf && (
            <div className="rounded-lg bg-zinc-800 p-4 shadow-2xl">

              <canvas
                ref={canvasRef}
                className="max-w-none rounded bg-white"
              />

            </div>
          )}

      </div>

      {/* CONTROLES */}

      {!loading &&
        !error &&
        pdf && (

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4">

            {/* ANTERIOR */}

            <button
              type="button"
              onClick={() =>
                setCurrentPage(
                  (page) =>
                    Math.max(
                      1,
                      page - 1
                    )
                )
              }
              disabled={
                currentPage === 1
              }
              className="rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:opacity-30"
            >
              ← Anterior
            </button>

            {/* PAGINA */}

            <div className="min-w-[120px] text-center text-sm text-zinc-400">
              Página{" "}
              <span className="font-semibold text-white">
                {currentPage}
              </span>{" "}
              de{" "}
              <span className="font-semibold text-white">
                {pdf.numPages}
              </span>
            </div>

            {/* SIGUIENTE */}

            <button
              type="button"
              onClick={() =>
                setCurrentPage(
                  (page) =>
                    Math.min(
                      pdf.numPages,
                      page + 1
                    )
                )
              }
              disabled={
                currentPage ===
                pdf.numPages
              }
              className="rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:opacity-30"
            >
              Siguiente →
            </button>

            <div className="mx-2 h-6 w-px bg-zinc-800" />

            {/* ZOOM MENOS */}

            <button
              type="button"
              onClick={() =>
                setScale(
                  (value) =>
                    Math.max(
                      0.5,
                      value - 0.1
                    )
                )
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 text-lg transition hover:bg-zinc-800"
            >
              -
            </button>

            {/* ZOOM */}

            <span className="w-14 text-center text-sm text-zinc-400">
              {Math.round(
                scale * 100
              )}
              %
            </span>

            {/* ZOOM MAS */}

            <button
              type="button"
              onClick={() =>
                setScale(
                  (value) =>
                    Math.min(
                      2,
                      value + 0.1
                    )
                )
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 text-lg transition hover:bg-zinc-800"
            >
              +
            </button>

          </div>
        )}

    </div>
  );
}