"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

type PDFJS = typeof import("pdfjs-dist");

type PageInfo = {
  pageNumber: number;
  selected: boolean;
};

export default function DividirPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const [pdfjs, setPdfjs] = useState<PDFJS | null>(null);

  const [selectionMode, setSelectionMode] = useState<
    "pages" | "range"
  >("pages");

  const [rangeText, setRangeText] = useState("");

  const [showRangePages, setShowRangePages] = useState(false);

  const [viewerPage, setViewerPage] = useState<number | null>(
    null
  );

  const [outputName, setOutputName] = useState(
    "paginas-seleccionadas"
  );

  /*
   * =========================================================
   * CARGAR PDF.JS SOLO EN CLIENTE
   * =========================================================
   */

  useEffect(() => {
    let mounted = true;

    async function loadPDFJS() {
      try {
        const module = await import("pdfjs-dist");

        module.GlobalWorkerOptions.workerSrc =
          "/pdf.worker.min.mjs";

        if (mounted) {
          setPdfjs(module);
        }
      } catch (err) {
        console.error(err);

        if (mounted) {
          setError("No se pudo cargar el visor PDF.");
        }
      }
    }

    loadPDFJS();

    return () => {
      mounted = false;
    };
  }, []);

  /*
   * =========================================================
   * CARGAR ARCHIVO
   * =========================================================
   */

  function handleFile(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("El archivo seleccionado no es un PDF.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("El PDF supera el límite de 50 MB.");
      return;
    }

    setFile(selectedFile);
    setPages([]);
    setRangeText("");
    setViewerPage(null);
    setShowRangePages(false);

    const originalName = selectedFile.name.replace(
      /\.pdf$/i,
      ""
    );

    setOutputName(`${originalName}-seleccionado`);

    event.target.value = "";
  }

  /*
   * =========================================================
   * LEER PDF
   * =========================================================
   */

  useEffect(() => {
    if (!file || !pdfjs) return;

    let cancelled = false;

    async function loadPDF() {
      try {
        setLoading(true);
        setError("");

       const arrayBuffer =
        await file!.arrayBuffer();

      const loadingTask =
        pdfjs!.getDocument({
          data: arrayBuffer,
        });

        const loadedPDF = await loadingTask.promise;

        if (cancelled) return;

        const pageList: PageInfo[] = [];

        for (
          let i = 1;
          i <= loadedPDF.numPages;
          i++
        ) {
          pageList.push({
            pageNumber: i,
            selected: false,
          });
        }

        setPages(pageList);
      } catch (err) {
        console.error("Error cargando PDF:", err);

        if (!cancelled) {
          setError(
            "No se pudo leer el PDF. Puede estar dañado."
          );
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
  }, [file, pdfjs]);

  /*
   * =========================================================
   * SELECCIÓN MANUAL
   * =========================================================
   */

  function togglePage(pageNumber: number) {
    setPages((prev) =>
      prev.map((page) =>
        page.pageNumber === pageNumber
          ? {
              ...page,
              selected: !page.selected,
            }
          : page
      )
    );
  }

  function selectAll() {
    setPages((prev) =>
      prev.map((page) => ({
        ...page,
        selected: true,
      }))
    );
  }

  function deselectAll() {
    setPages((prev) =>
      prev.map((page) => ({
        ...page,
        selected: false,
      }))
    );
  }

  /*
   * =========================================================
   * PARSEAR RANGOS
   *
   * Ejemplos:
   *
   * 1-5
   * 1-5,8-10
   * 1-5,8,10-15
   * =========================================================
   */

  function parseRanges(
    value: string,
    totalPages: number
  ): number[] {
    const result = new Set<number>();

    if (!value.trim()) {
      return [];
    }

    const parts = value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    for (const part of parts) {
      /*
       * Rango:
       * 1-5
       */
      if (part.includes("-")) {
        const range = part.split("-");

        if (range.length !== 2) {
          continue;
        }

        const start = Number(range[0].trim());
        const end = Number(range[1].trim());

        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end)
        ) {
          continue;
        }

        if (
          start < 1 ||
          end > totalPages ||
          start > end
        ) {
          continue;
        }

        for (let i = start; i <= end; i++) {
          result.add(i);
        }
      } else {
        /*
         * Página individual:
         * 8
         */
        const page = Number(part);

        if (
          Number.isInteger(page) &&
          page >= 1 &&
          page <= totalPages
        ) {
          result.add(page);
        }
      }
    }

    return Array.from(result).sort((a, b) => a - b);
  }

  /*
   * =========================================================
   * APLICAR RANGOS
   * =========================================================
   */

  function applyRanges() {
    if (!pages.length) return;

    const selected = parseRanges(
      rangeText,
      pages.length
    );

    if (selected.length === 0) {
      setError(
        "Introduce rangos válidos. Ejemplo: 1-5, 8-12, 20-25"
      );
      return;
    }

    setError("");

    setPages((prev) =>
      prev.map((page) => ({
        ...page,
        selected: selected.includes(
          page.pageNumber
        ),
      }))
    );
  }

  /*
   * =========================================================
   * PÁGINAS SELECCIONADAS
   * =========================================================
   */

  const selectedPages = pages
    .filter((page) => page.selected)
    .map((page) => page.pageNumber);

  /*
   * =========================================================
   * PÁGINAS DE LOS RANGOS
   *
   * Esto sirve únicamente para mostrar las miniaturas
   * cuando el usuario activa:
   *
   * "Mostrar páginas seleccionadas"
   * =========================================================
   */

  const rangePreviewPages = parseRanges(
    rangeText,
    pages.length
  );

  /*
   * =========================================================
   * DESCARGAR SELECCIONADAS
   * =========================================================
   */

  async function downloadSelected() {
    if (!file) return;

    if (selectedPages.length === 0) {
      setError("Selecciona al menos una página.");
      return;
    }

    try {
      setProcessing(true);
      setError("");

      const arrayBuffer = await file.arrayBuffer();

      const sourcePDF =
        await PDFDocument.load(arrayBuffer);

      const outputPDF =
        await PDFDocument.create();

      const copiedPages =
        await outputPDF.copyPages(
          sourcePDF,
          selectedPages.map((page) => page - 1)
        );

      copiedPages.forEach((page) => {
        outputPDF.addPage(page);
      });

      const pdfBytes =
        await outputPDF.save();

      const safeName =
        outputName.trim() ||
        "paginas-seleccionadas";

      downloadBytes(
        pdfBytes,
        `${safeName}.pdf`
      );
    } catch (err) {
      console.error(err);

      setError(
        "No se pudieron extraer las páginas."
      );
    } finally {
      setProcessing(false);
    }
  }

  /*
   * =========================================================
   * SEPARAR TODAS LAS PÁGINAS
   * =========================================================
   */

  async function splitAllPages() {
    if (!file || pages.length === 0) return;

    try {
      setProcessing(true);
      setError("");

      const arrayBuffer =
        await file.arrayBuffer();

      const sourcePDF =
        await PDFDocument.load(arrayBuffer);

      const zip = new JSZip();

      const totalPages =
        sourcePDF.getPageCount();

      for (
        let i = 0;
        i < totalPages;
        i++
      ) {
        const newPDF =
          await PDFDocument.create();

        const copied =
          await newPDF.copyPages(
            sourcePDF,
            [i]
          );

        newPDF.addPage(copied[0]);

        const pdfBytes =
          await newPDF.save();

        zip.file(
          `pagina-${i + 1}.pdf`,
          pdfBytes
        );
      }

      const zipBytes =
        await zip.generateAsync({
          type: "uint8array",
        });

      downloadBytes(
        zipBytes,
        "paginas-separadas.zip"
      );
    } catch (err) {
      console.error(err);

      setError(
        "No se pudieron separar las páginas."
      );
    } finally {
      setProcessing(false);
    }
  }

  /*
   * =========================================================
   * DESCARGAR BYTES
   * =========================================================
   */

  function downloadBytes(
    bytes: Uint8Array,
    filename: string
  ) {
    const buffer =
      new ArrayBuffer(bytes.byteLength);

    new Uint8Array(buffer).set(bytes);

    const blob =
      new Blob([buffer], {
        type: filename.endsWith(".zip")
          ? "application/zip"
          : "application/pdf",
      });

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /*
   * =========================================================
   * CAMBIAR PDF
   * =========================================================
   */

  function removeFile() {
    setFile(null);
    setPages([]);
    setViewerPage(null);
    setRangeText("");
    setShowRangePages(false);
    setError("");
    setOutputName("paginas-seleccionadas");
  }

  /*
   * =========================================================
   * RENDER
   * =========================================================
   */

  return (
    <main className="min-h-screen bg-zinc-950 text-white">

      <div className="mx-auto max-w-6xl px-6 py-10">

        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
        >
          <span className="text-xl">
            ←
          </span>

          Volver al inicio
        </Link>

        <h1 className="text-4xl font-bold">
          Dividir PDF
        </h1>

        <p className="mt-2 text-zinc-400">
          Selecciona páginas específicas,
          utiliza rangos o separa todo el documento.
        </p>

        {error && (
          <div className="mt-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-red-300">
            ⚠️ {error}
          </div>
        )}

        {!file && (
          <div className="mt-10 rounded-3xl border border-dashed border-zinc-700 bg-zinc-900/70 p-12 text-center transition hover:border-zinc-500">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-zinc-800 text-4xl">
              ✂️
            </div>

            <h2 className="mt-6 text-2xl font-semibold">
              Selecciona un PDF
            </h2>

            <p className="mt-2 text-zinc-500">
              Elige el documento que quieres dividir.
            </p>

            <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200">

              Seleccionar PDF

              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFile}
                className="hidden"
              />

            </label>

            <p className="mt-4 text-xs text-zinc-600">
              Máximo 50 MB
            </p>

          </div>
        )}

        {file && (
          <>

            {/* ================================================= */}
            {/* INFORMACIÓN DEL PDF */}
            {/* ================================================= */}

            <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:flex-row sm:items-center">

              <div className="flex min-w-0 items-center gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-2xl">
                  📄
                </div>

                <div className="min-w-0">

                  <p
                    className="truncate font-medium"
                    title={file.name}
                  >
                    {file.name}
                  </p>

                  <p className="text-sm text-zinc-500">
                    {pages.length} páginas ·{" "}
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>

                </div>

              </div>

              <button
                type="button"
                onClick={removeFile}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800"
              >
                Cambiar PDF
              </button>

            </div>

             {/* ================================================= */}
                {/* NOMBRE DEL ARCHIVO */}
                {/* ================================================= */}

                <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

                  <h2 className="text-lg font-semibold">
                    Nombre del archivo
                  </h2>

                  <p className="mt-1 text-sm text-zinc-500">
                    Escribe el nombre que tendrá el PDF descargado.
                  </p>

                  <div className="mt-4 flex items-center gap-2">

                    <input
                      type="text"
                      value={outputName}
                      onChange={(e) =>
                        setOutputName(
                          e.target.value
                        )
                      }
                      placeholder="Nombre del archivo"
                      className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none placeholder:text-zinc-600 focus:border-zinc-400"
                    />

                    <span className="text-sm text-zinc-500">
                      .pdf
                    </span>

                  </div>

                </div>

            {loading && (
              <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-zinc-400">
                Cargando páginas...
              </div>
            )}

            {!loading && pages.length > 0 && (
              <>

                {/* ================================================= */}
                {/* SELECCIÓN */}
                {/* ================================================= */}

                <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div>

                      <h2 className="text-xl font-semibold">
                        Seleccionar páginas
                      </h2>

                      <p className="mt-1 text-sm text-zinc-500">
                        Selecciona páginas individuales
                        o utiliza rangos.
                      </p>

                    </div>

                    <div className="flex gap-2">

                      <button
                        type="button"
                        onClick={selectAll}
                        className="rounded-lg border border-zinc-700 px-3 py-2 text-sm transition hover:bg-zinc-800"
                      >
                        Todas
                      </button>

                      <button
                        type="button"
                        onClick={deselectAll}
                        className="rounded-lg border border-zinc-700 px-3 py-2 text-sm transition hover:bg-zinc-800"
                      >
                        Ninguna
                      </button>

                    </div>

                  </div>

                  {/* ================================================= */}
                  {/* TABS */}
                  {/* ================================================= */}

                  <div className="mt-6 flex rounded-xl bg-zinc-950 p-1">

                    <button
                      type="button"
                      onClick={() =>
                        setSelectionMode("pages")
                      }
                      className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                        selectionMode === "pages"
                          ? "bg-zinc-800 text-white"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Páginas específicas
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectionMode("range")
                      }
                      className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                        selectionMode === "range"
                          ? "bg-zinc-800 text-white"
                          : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Rangos
                    </button>

                  </div>

                  {/* ================================================= */}
                  {/* PÁGINAS ESPECÍFICAS */}
                  {/* ================================================= */}

                  {selectionMode === "pages" && (

                    <div className="mt-6">

                      <div className="mb-4 flex items-center justify-between">

                        <p className="text-sm text-zinc-400">
                          Selecciona las páginas:
                        </p>

                        <p className="text-sm font-medium">
                          {selectedPages.length} seleccionadas
                        </p>

                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">

                        {pages.map((page) => (

                          <PageThumbnail
                            key={page.pageNumber}
                            pageNumber={page.pageNumber}
                            selected={page.selected}
                            file={file}
                            pdfjs={pdfjs}
                            onToggle={() =>
                              togglePage(
                                page.pageNumber
                              )
                            }
                            onView={() =>
                              setViewerPage(
                                page.pageNumber
                              )
                            }
                          />

                        ))}

                      </div>

                    </div>

                  )}

                  {/* ================================================= */}
                  {/* RANGOS */}
                  {/* ================================================= */}

                  {selectionMode === "range" && (

                    <div className="mt-6">

                      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">

                        <h3 className="font-semibold">
                          Seleccionar por rangos
                        </h3>

                        <p className="mt-1 text-sm text-zinc-500">
                          Puedes introducir varios rangos
                          separados por comas.
                        </p>

                        <input
                          type="text"
                          value={rangeText}
                          onChange={(e) =>
                            setRangeText(
                              e.target.value
                            )
                          }
                          placeholder="Ej. 1-5, 8-12, 20-25"
                          className="mt-4 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white outline-none placeholder:text-zinc-600 focus:border-zinc-400"
                        />

                        <p className="mt-2 text-xs text-zinc-600">
                          Ejemplos: 1-10 · 1-5, 8-15 ·
                          1-5, 10, 20-25
                        </p>

                        <button
                          type="button"
                          onClick={applyRanges}
                          className="mt-4 w-full rounded-xl bg-white py-3 font-semibold text-black transition hover:bg-zinc-200"
                        >
                          Aplicar rangos
                        </button>

                      </div>

                      {/* ================================================= */}
                      {/* MOSTRAR PÁGINAS */}
                      {/* ================================================= */}

                      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition hover:bg-zinc-900">

                        <div>

                          <p className="font-medium">
                            Mostrar páginas seleccionadas
                          </p>

                          <p className="mt-1 text-sm text-zinc-500">
                            Muestra las miniaturas de las
                            páginas incluidas en los rangos.
                          </p>

                        </div>

                        <input
                          type="checkbox"
                          checked={showRangePages}
                          onChange={(e) =>
                            setShowRangePages(
                              e.target.checked
                            )
                          }
                          className="h-5 w-5 accent-white"
                        />

                      </label>

                      {/* ================================================= */}
                      {/* MINIATURAS DEL RANGO */}
                      {/* ================================================= */}

                      {showRangePages && (
                        <div className="mt-6">

                          {rangePreviewPages.length === 0 ? (

                            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-center text-sm text-zinc-500">
                              Introduce un rango válido
                              para mostrar las páginas.
                            </div>

                          ) : (

                            <>
                              <div className="mb-4 flex items-center justify-between">

                                <div>

                                  <p className="font-medium">
                                    Vista previa
                                  </p>

                                  <p className="text-sm text-zinc-500">
                                    {rangePreviewPages.length} páginas
                                  </p>

                                </div>

                              </div>

                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">

                                {rangePreviewPages.map(
                                  (pageNumber) => {

                                    const page =
                                      pages.find(
                                        (p) =>
                                          p.pageNumber ===
                                          pageNumber
                                      );

                                    if (!page) return null;

                                    return (
                                      <PageThumbnail
                                        key={pageNumber}
                                        pageNumber={
                                          pageNumber
                                        }
                                        selected={
                                          page.selected
                                        }
                                        file={file}
                                        pdfjs={pdfjs}
                                        onToggle={() =>
                                          togglePage(
                                            pageNumber
                                          )
                                        }
                                        onView={() =>
                                          setViewerPage(
                                            pageNumber
                                          )
                                        }
                                      />
                                    );
                                  }
                                )}

                              </div>

                            </>

                          )}

                        </div>
                      )}

                    </div>

                  )}

                </div>

                {/* ================================================= */}
                {/* RESUMEN */}
                {/* ================================================= */}

                <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div>

                      <p className="font-semibold">
                        {selectedPages.length} páginas seleccionadas
                      </p>

                      <p className="mt-1 text-sm text-zinc-500">

                        {selectedPages.length > 0
                          ? `Páginas: ${selectedPages.join(
                              ", "
                            )}`
                          : "No has seleccionado ninguna página."}

                      </p>

                    </div>

                  </div>

                </div>

               

                {/* ================================================= */}
                {/* OPCIONES */}
                {/* ================================================= */}

                <div className="mt-6 grid gap-4 md:grid">

                  {/* DESCARGAR SELECCIONADAS */}

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

  <div className="flex items-center gap-4">

    {/* ICONO */}
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-xl">
      📄
    </div>

    {/* TEXTO */}
    <div className="min-w-0">
      <h3 className="font-semibold">
        Descargar seleccionadas
      </h3>

      <p className="mt-1 text-sm text-zinc-500">
        Junta únicamente las páginas
        seleccionadas en un PDF.
      </p>
    </div>

    {/* BOTÓN A LA DERECHA */}
    <button
      type="button"
      onClick={downloadSelected}
      disabled={
        processing ||
        selectedPages.length === 0
      }
      className="ml-auto shrink-0 rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {processing
        ? "Procesando..."
        : "📄 Descargar PDF"}
    </button>

  </div>

</div>

                

                </div>

              </>
            )}

          </>
        )}

      </div>

      {/* ===================================================== */}
      {/* VISOR GRANDE */}
      {/* ===================================================== */}

      {viewerPage !== null &&
        file &&
        pdfjs && (
          <PDFViewer
            file={file}
            pageNumber={viewerPage}
            pdfjs={pdfjs}
            totalPages={pages.length}
            onClose={() =>
              setViewerPage(null)
            }
            onChangePage={(page) =>
              setViewerPage(page)
            }
          />
        )}

    </main>
  );
}

/*
 * ===========================================================
 * MINIATURA
 * ===========================================================
 */

function PageThumbnail({
  file,
  pageNumber,
  selected,
  pdfjs,
  onToggle,
  onView,
}: {
  file: File;
  pageNumber: number;
  selected: boolean;
  pdfjs: PDFJS | null;
  onToggle: () => void;
  onView: () => void;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const [error, setError] =
    useState(false);

  useEffect(() => {
    if (!pdfjs) return;

    let cancelled = false;

    async function renderThumbnail() {
      try {
        setError(false);

        const arrayBuffer =
          await file.arrayBuffer();

        const loadingTask =
        pdfjs!.getDocument({
          data: arrayBuffer,
        });
        const pdf =
          await loadingTask.promise;

        if (cancelled) return;

        const page =
          await pdf.getPage(pageNumber);

        if (cancelled) return;

        const viewport =
          page.getViewport({
            scale: 0.45,
          });

        const canvas =
          canvasRef.current;

        if (!canvas) return;

        const context =
          canvas.getContext("2d");

        if (!context) return;

        canvas.width =
          Math.ceil(viewport.width);

        canvas.height =
          Math.ceil(viewport.height);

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

    renderThumbnail();

    return () => {
      cancelled = true;
    };
  }, [
    file,
    pageNumber,
    pdfjs,
  ]);

  return (
    <div
  className={`relative overflow-hidden rounded-xl border transition ${
    selected
      ? "border-blue-500 bg-blue-950/30"
      : "border-zinc-800 bg-zinc-950"
  }`}
>
  <button
    type="button"
    onClick={onToggle}
    className="block w-full p-2 text-left"
  >
    <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-lg bg-white">
      {error ? (
        <span className="text-3xl">
          📄
        </span>
      ) : (
        <canvas
          ref={canvasRef}
          className="max-h-full max-w-full"
        />
      )}

      {/* MARCA DE SELECCIÓN */}
      {selected && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-950/30">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white shadow-lg">
            ✓
          </div>
        </div>
      )}
    </div>

    <div className="mt-2 flex items-center justify-between">
      <span className="text-sm font-medium">
        Página {pageNumber}
      </span>

      <span
        className={`flex h-5 w-5 items-center justify-center rounded border text-xs ${
          selected
            ? "border-blue-500 bg-blue-500 text-white"
            : "border-zinc-600"
        }`}
      >
        {selected ? "✓" : ""}
      </span>
    </div>
  </button>

  {/* VISUALIZAR */}
  <button
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      onView();
    }}
    title="Ver página grande"
    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-black/80 text-lg backdrop-blur transition hover:bg-zinc-800"
  >
    <img
      src="/eye.png"
      alt="Ver PDF"
      className="h-5 w-5"
    />
  </button>
</div>
  );
}

/*
 * ===========================================================
 * VISOR GRANDE
 * ===========================================================
 */

function PDFViewer({
  file,
  pageNumber,
  pdfjs,
  totalPages,
  onClose,
  onChangePage,
}: {
  file: File;
  pageNumber: number;
  pdfjs: PDFJS;
  totalPages: number;
  onClose: () => void;
  onChangePage: (page: number) => void;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const renderTaskRef =
    useRef<any>(null);

  const [scale, setScale] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      try {
        setLoading(true);

        const arrayBuffer =
          await file.arrayBuffer();

        const loadingTask =
          pdfjs.getDocument({
            data: arrayBuffer,
          });

        const pdf =
          await loadingTask.promise;

        if (cancelled) return;

        const page =
          await pdf.getPage(pageNumber);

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

        /*
         * CANCELAR RENDER ANTERIOR
         */

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {}
        }

        canvas.width =
          Math.ceil(viewport.width);

        canvas.height =
          Math.ceil(viewport.height);

        context.clearRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        const renderTask =
          page.render({
            canvas,
            canvasContext: context,
            viewport,
          });

        renderTaskRef.current =
          renderTask;

        try {
          await renderTask.promise;
        } catch (err) {
          if (
            err &&
            typeof err === "object" &&
            "name" in err &&
            err.name ===
              "RenderingCancelledException"
          ) {
            return;
          }

          throw err;
        }

      } catch (err) {
        if (!cancelled) {
          console.error(
            "Error renderizando página:",
            err
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }

      renderTaskRef.current = null;
    };
  }, [
    file,
    pageNumber,
    scale,
    pdfjs,
  ]);

  /*
   * =========================================================
   * TECLADO
   * =========================================================
   */

  useEffect(() => {
    function keyboard(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        onClose();
      }

      if (
        event.key === "ArrowLeft" &&
        pageNumber > 1
      ) {
        onChangePage(
          pageNumber - 1
        );
      }

      if (
        event.key === "ArrowRight" &&
        pageNumber < totalPages
      ) {
        onChangePage(
          pageNumber + 1
        );
      }
    }

    window.addEventListener(
      "keydown",
      keyboard
    );

    return () => {
      window.removeEventListener(
        "keydown",
        keyboard
      );
    };
  }, [
    pageNumber,
    totalPages,
    onClose,
    onChangePage,
  ]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">

      {/* HEADER */}

      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-4">

        <div className="min-w-0">

          <p className="max-w-[70vw] truncate font-semibold">
            {file.name}
          </p>

          <p className="text-sm text-zinc-500">
            Página {pageNumber} de{" "}
            {totalPages}
          </p>

        </div>

        <button
          type="button"
          onClick={onClose}
          title="Cerrar"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          ✕
        </button>

      </div>

      {/* DOCUMENTO */}

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-6">

        {loading && (
          <div className="absolute z-10 rounded-xl bg-zinc-900 px-5 py-3 text-zinc-400">
            Cargando página...
          </div>
        )}

        <div className="rounded-lg bg-zinc-800 p-4 shadow-2xl">

          <canvas
            ref={canvasRef}
            className="max-w-none rounded bg-white"
          />

        </div>

      </div>

      {/* CONTROLES */}

      <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-t border-zinc-800 bg-zinc-950 px-5 py-4">

        <button
          type="button"
          onClick={() =>
            onChangePage(
              Math.max(
                1,
                pageNumber - 1
              )
            )
          }
          disabled={
            pageNumber === 1
          }
          className="rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:opacity-30"
        >
          ← Anterior
        </button>

        <span className="min-w-[120px] text-center text-sm text-zinc-400">
          Página{" "}
          <strong className="text-white">
            {pageNumber}
          </strong>{" "}
          de{" "}
          <strong className="text-white">
            {totalPages}
          </strong>
        </span>

        <button
          type="button"
          onClick={() =>
            onChangePage(
              Math.min(
                totalPages,
                pageNumber + 1
              )
            )
          }
          disabled={
            pageNumber === totalPages
          }
          className="rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:opacity-30"
        >
          Siguiente →
        </button>

        <div className="mx-2 h-6 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={() =>
            setScale((value) =>
              Math.max(
                0.5,
                value - 0.1
              )
            )
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 text-lg hover:bg-zinc-800"
          title="Alejar"
        >
          −
        </button>

        <span className="w-14 text-center text-sm text-zinc-400">
          {Math.round(
            scale * 100
          )}
          %
        </span>

        <button
          type="button"
          onClick={() =>
            setScale((value) =>
              Math.min(
                2,
                value + 0.1
              )
            )
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 text-lg hover:bg-zinc-800"
          title="Acercar"
        >
          +
        </button>

      </div>

    </div>
  );
}