"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

type PDFJS = typeof import("pdfjs-dist");

type PageInfo = {
  pageNumber: number;
  originalPosition: number;
};

export default function OrdenarPDFPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");

  const [pdfjs, setPdfjs] = useState<PDFJS | null>(null);

  const [viewerPage, setViewerPage] =
    useState<number | null>(null);

  const [fileName, setFileName] =
    useState("");

  const [draggedIndex, setDraggedIndex] =
    useState<number | null>(null);

  /*
   * =========================================
   * CARGAR PDF.JS
   * =========================================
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
          setError(
            "No se pudo cargar el visor PDF."
          );
        }
      }
    }

    loadPDFJS();

    return () => {
      mounted = false;
    };
  }, []);

  /*
   * =========================================
   * SELECCIONAR PDF
   * =========================================
   */

  function handleFile(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile =
      event.target.files?.[0];

    if (!selectedFile) return;

    setError("");

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name
        .toLowerCase()
        .endsWith(".pdf")
    ) {
      setError(
        "El archivo seleccionado no es un PDF."
      );

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(
        "El PDF supera el límite de 50 MB."
      );

      return;
    }

    const originalName =
      selectedFile.name.replace(
        /\.pdf$/i,
        ""
      );

    setFile(selectedFile);
    setFileName(
      `${originalName}-ordenado`
    );

    setPages([]);
    setViewerPage(null);

    event.target.value = "";
  }

  /* LEER PDF */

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

        const loadedPDF =
          await loadingTask.promise;

        if (cancelled) return;

        const pageList: PageInfo[] = [];

        for (
          let i = 1;
          i <= loadedPDF.numPages;
          i++
        ) {
          pageList.push({
            pageNumber: i,
            originalPosition: i,
          });
        }

        setPages(pageList);
      } catch (err) {
        console.error(
          "Error cargando PDF:",
          err
        );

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
   * =========================================
   * DRAG & DROP
   * =========================================
   */

  function handleDragStart(
    index: number
  ) {
    setDraggedIndex(index);
  }

  function handleDragOver(
    event: React.DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
  }

  function handleDrop(
    event: React.DragEvent<HTMLDivElement>,
    targetIndex: number
  ) {
    event.preventDefault();

    if (
      draggedIndex === null ||
      draggedIndex === targetIndex
    ) {
      setDraggedIndex(null);
      return;
    }

    setPages((prev) => {
      const newPages = [...prev];

      const draggedPage =
        newPages[draggedIndex];

      newPages.splice(
        draggedIndex,
        1
      );

      newPages.splice(
        targetIndex,
        0,
        draggedPage
      );

      return newPages;
    });

    setDraggedIndex(null);
  }

  function handleDragEnd() {
    setDraggedIndex(null);
  }

  /*
   * =========================================
   * MOVER ARRIBA
   * =========================================
   */

  function moveUp(index: number) {
    if (index === 0) return;

    setPages((prev) => {
      const newPages = [...prev];

      [
        newPages[index - 1],
        newPages[index],
      ] = [
        newPages[index],
        newPages[index - 1],
      ];

      return newPages;
    });
  }

  /*
   * =========================================
   * MOVER ABAJO
   * =========================================
   */

  function moveDown(index: number) {
    if (
      index === pages.length - 1
    ) {
      return;
    }

    setPages((prev) => {
      const newPages = [...prev];

      [
        newPages[index],
        newPages[index + 1],
      ] = [
        newPages[index + 1],
        newPages[index],
      ];

      return newPages;
    });
  }

  /*
   * =========================================
   * RESTAURAR ORDEN
   * =========================================
   */

  function restoreOrder() {
    setPages((prev) =>
      [...prev].sort(
        (a, b) =>
          a.originalPosition -
          b.originalPosition
      )
    );
  }

  /*
   * =========================================
   * VERIFICAR SI CAMBIÓ
   * =========================================
   */

  const orderChanged =
    pages.some(
      (page, index) =>
        page.originalPosition !==
        index + 1
    );

  /*
   * =========================================
   * GUARDAR PDF
   * =========================================
   */

  async function downloadOrderedPDF() {
    if (!file) return;

    if (pages.length === 0) {
      setError(
        "No hay páginas para ordenar."
      );

      return;
    }

    try {
      setProcessing(true);
      setError("");

      const arrayBuffer =
        await file.arrayBuffer();

      const sourcePDF =
        await PDFDocument.load(
          arrayBuffer
        );

      const outputPDF =
        await PDFDocument.create();

      const pageIndexes =
        pages.map(
          (page) =>
            page.pageNumber - 1
        );

      const copiedPages =
        await outputPDF.copyPages(
          sourcePDF,
          pageIndexes
        );

      copiedPages.forEach(
        (page) => {
          outputPDF.addPage(page);
        }
      );

      const pdfBytes =
        await outputPDF.save();

      let finalName =
        fileName.trim();

      if (!finalName) {
        finalName =
          "documento-ordenado";
      }

      finalName =
        finalName.replace(
          /\.pdf$/i,
          ""
        );

      downloadBytes(
        pdfBytes,
        `${finalName}.pdf`
      );
    } catch (err) {
      console.error(err);

      setError(
        "No se pudo crear el PDF ordenado."
      );
    } finally {
      setProcessing(false);
    }
  }

  /*
   * =========================================
   * DESCARGAR
   * =========================================
   */

  function downloadBytes(
    bytes: Uint8Array,
    filename: string
  ) {
    const buffer =
      new ArrayBuffer(
        bytes.byteLength
      );

    new Uint8Array(buffer).set(
      bytes
    );

    const blob = new Blob(
      [buffer],
      {
        type: "application/pdf",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(
      link
    );

    link.click();

    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /*
   * =========================================
   * CAMBIAR PDF
   * =========================================
   */

  function removeFile() {
    setFile(null);
    setPages([]);
    setViewerPage(null);
    setFileName("");
    setError("");
  }

  /*
   * =========================================
   * RENDER
   * =========================================
   */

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
          Ordenar PDF
        </h1>

        <p className="mt-2 text-zinc-400">
          Cambia el orden de las páginas
          de tu documento.
        </p>

        {/* ERROR */}

        {error && (
          <div className="mt-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-red-300">
            ⚠️ {error}
          </div>
        )}

        {/* ================================= */}
        {/* SIN ARCHIVO */}
        {/* ================================= */}

        {!file && (
          <div className="mt-10 rounded-3xl border border-dashed border-zinc-700 bg-zinc-900/70 p-12 text-center transition hover:border-zinc-500">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-zinc-800 text-4xl">
              ↕️
            </div>

            <h2 className="mt-6 text-2xl font-semibold">
              Selecciona un PDF
            </h2>

            <p className="mt-2 text-zinc-500">
              Elige el documento cuyas
              páginas quieres ordenar.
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

        {/* ================================= */}
        {/* CON ARCHIVO */}
        {/* ================================= */}

        {file && (
          <>

            {/* INFORMACIÓN */}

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
                    {(
                      file.size /
                      1024 /
                      1024
                    ).toFixed(2)}{" "}
                    MB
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

            {/* LOADING */}

            {loading && (
              <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-zinc-400">
                Cargando páginas...
              </div>
            )}

            {/* ================================= */}
            {/* PAGINAS */}
            {/* ================================= */}

            {!loading &&
              pages.length > 0 && (
                <>

                  <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

                    {/* HEADER */}

                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                      <div>

                        <h2 className="text-xl font-semibold">
                          Ordenar páginas
                        </h2>

                        <p className="mt-1 text-sm text-zinc-500">
                          Arrastra las páginas
                          para cambiar su
                          posición.
                        </p>

                      </div>

                      <button
                        type="button"
                        onClick={restoreOrder}
                        disabled={!orderChanged}
                        className="rounded-lg border border-zinc-700 px-4 py-2 text-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ↩ Restaurar orden
                      </button>

                    </div>

                    {/* AYUDA */}

                    <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">

                      <div className="flex flex-wrap gap-x-6 gap-y-2">

                        <span>
                          🖱️ Arrastra una
                          página
                        </span>

                        <span>
                          ↑↓ Usa los
                          botones para
                          moverla
                        </span>

                        <span>
                          👁️ Ver página
                        </span>

                      </div>

                    </div>

                    {/* GRID */}

                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">

                      {pages.map(
                        (
                          page,
                          index
                        ) => (
                          <SortablePageThumbnail
                            key={
                              page.originalPosition
                            }
                            page={
                              page
                            }
                            index={
                              index
                            }
                            file={
                              file
                            }
                            pdfjs={
                              pdfjs
                            }
                            isDragging={
                              draggedIndex ===
                              index
                            }
                            onDragStart={() =>
                              handleDragStart(
                                index
                              )
                            }
                            onDragOver={
                              handleDragOver
                            }
                            onDrop={(
                              event
                            ) =>
                              handleDrop(
                                event,
                                index
                              )
                            }
                            onDragEnd={
                              handleDragEnd
                            }
                            onMoveUp={() =>
                              moveUp(
                                index
                              )
                            }
                            onMoveDown={() =>
                              moveDown(
                                index
                              )
                            }
                            onView={() =>
                              setViewerPage(
                                page.pageNumber
                              )
                            }
                          />
                        )
                      )}

                    </div>

                  </div>

                  {/* ================================= */}
                  {/* RESUMEN */}
                  {/* ================================= */}

                  <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">

                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                      <div>

                        <p className="font-semibold">
                          Orden actual
                        </p>

                        <p className="mt-1 text-sm text-zinc-500">

                          {pages
                            .map(
                              (
                                page
                              ) =>
                                page.pageNumber
                            )
                            .join(
                              " → "
                            )}

                        </p>

                      </div>

                      <div className="rounded-lg bg-zinc-800 px-4 py-2 text-sm">

                        {orderChanged ? (
                          <span className="text-green-400">
                            ✓ Orden modificado
                          </span>
                        ) : (
                          <span className="text-zinc-400">
                            Orden original
                          </span>
                        )}

                      </div>

                    </div>

                  </div>

                  {/* ================================= */}
                  {/* NOMBRE Y DESCARGA */}
                  {/* ================================= */}

                  <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">

                    <h2 className="text-xl font-semibold">
                      Guardar PDF
                    </h2>

                    <p className="mt-1 text-sm text-zinc-500">
                      Elige el nombre del
                      archivo resultante.
                    </p>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row">

                      <div className="flex min-w-0 flex-1 items-center rounded-xl border border-zinc-700 bg-zinc-950">

                        <input
                          type="text"
                          value={
                            fileName
                          }
                          onChange={(
                            event
                          ) =>
                            setFileName(
                              event
                                .target
                                .value
                            )
                          }
                          placeholder="Nombre del archivo"
                          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-white outline-none"
                        />

                        <span className="px-4 text-sm text-zinc-600">
                          .pdf
                        </span>

                      </div>

                      <button
                        type="button"
                        onClick={
                          downloadOrderedPDF
                        }
                        disabled={
                          processing
                        }
                        className="rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                      >

                        {processing
                          ? "Procesando..."
                          : "📄 Descargar PDF"}

                      </button>

                    </div>

                  </div>

                </>
              )}

          </>
        )}

      </div>

      {/* ================================= */}
      {/* VISOR GRANDE */}
      {/* ================================= */}

      {viewerPage !== null &&
        file &&
        pdfjs && (
          <PDFViewer
            file={file}
            pageNumber={
              viewerPage
            }
            pdfjs={pdfjs}
            totalPages={
              pages.length
            }
            onClose={() =>
              setViewerPage(
                null
              )
            }
            onChangePage={(
              page
            ) =>
              setViewerPage(
                page
              )
            }
          />
        )}

    </main>
  );
}


/* ========================================= */
/* MINIATURA ORDENABLE */
/* ========================================= */

function SortablePageThumbnail({
  page,
  index,
  file,
  pdfjs,
  isDragging,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveUp,
  onMoveDown,
  onView,
}: {
  page: PageInfo;
  index: number;
  file: File;
  pdfjs: PDFJS | null;
  isDragging: boolean;
  onDragStart: () => void;
  onDragOver: (
    event: React.DragEvent<HTMLDivElement>
  ) => void;
  onDrop: (
    event: React.DragEvent<HTMLDivElement>
  ) => void;
  onDragEnd: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onView: () => void;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const [error, setError] =
    useState(false);

  /*
   * =========================================
   * RENDER MINIATURA
   * =========================================
   */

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

        const pdfPage =
          await pdf.getPage(
            page.pageNumber
          );

        if (cancelled) return;

        const viewport =
          pdfPage.getViewport({
            scale: 0.45,
          });

        const canvas =
          canvasRef.current;

        if (!canvas) return;

        const context =
          canvas.getContext(
            "2d"
          );

        if (!context) return;

        canvas.width =
          Math.ceil(
            viewport.width
          );

        canvas.height =
          Math.ceil(
            viewport.height
          );

        await pdfPage.render({
          canvas,
          canvasContext:
            context,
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
    page.pageNumber,
    pdfjs,
  ]);

  /*
   * =========================================
   * RENDER
   * =========================================
   */

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`relative overflow-hidden rounded-xl border bg-zinc-950 transition ${
        isDragging
          ? "scale-95 border-white opacity-40"
          : "border-zinc-800 hover:border-zinc-600"
      }`}
    >

      {/* NUMERO DE ORDEN */}

      <div className="absolute left-3 top-3 z-10 flex h-8 min-w-8 items-center justify-center rounded-lg bg-black/80 px-2 text-sm font-bold backdrop-blur">

        {index + 1}

      </div>

      {/* PAGINA */}

      <div className="p-2">

        <div className="relative flex h-48 cursor-grab items-center justify-center overflow-hidden rounded-lg bg-white active:cursor-grabbing">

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

          {/* OJO */}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onView();
            }}
            title="Ver página grande"
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-black/80 backdrop-blur transition hover:bg-zinc-800"
          >

            <img
              src="/eye.png"
              alt="Ver PDF"
              className="h-5 w-5"
            />

          </button>

        </div>

        {/* INFORMACION */}

        <div className="mt-2 flex items-center justify-between">

          <div>

            <p className="text-sm font-medium">
              Página{" "}
              {page.pageNumber}
            </p>

            <p className="text-xs text-zinc-600">
              Posición{" "}
              {index + 1}
            </p>

          </div>

          {/* CONTROLES */}

          <div className="flex gap-1">

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onMoveUp();
              }}
              disabled={
                index === 0
              }
              title="Mover arriba"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 text-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-20"
            >
              ↑
            </button>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onMoveDown();
              }}
              disabled={
                index ===
                999999
              }
              title="Mover abajo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 text-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-20"
            >
              ↓
            </button>

          </div>

        </div>

      </div>

      {/* INDICADOR */}

      {page.originalPosition !==
        index + 1 && (
        <div className="border-t border-zinc-800 px-3 py-2 text-center text-xs text-zinc-500">

          Original: página{" "}
          {page.originalPosition}

        </div>
      )}

    </div>
  );
}


/* ========================================= */
/* VISOR GRANDE */
/* ========================================= */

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
  onChangePage: (
    page: number
  ) => void;
}) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const renderTaskRef =
    useRef<any>(null);

  const [scale, setScale] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  /*
   * =========================================
   * OBTENER PDF
   * =========================================
   */

  async function getPDFPage() {
    const arrayBuffer =
      await file.arrayBuffer();

    const loadingTask =
      pdfjs.getDocument({
        data: arrayBuffer,
      });

    return loadingTask.promise;
  }

  /*
   * =========================================
   * RENDER PAGINA
   * =========================================
   */

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      try {
        setLoading(true);

        const pdf =
          await getPDFPage();

        if (cancelled) return;

        const page =
          await pdf.getPage(
            pageNumber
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
          canvas.getContext(
            "2d"
          );

        if (!context) return;

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {}
        }

        canvas.width =
          Math.ceil(
            viewport.width
          );

        canvas.height =
          Math.ceil(
            viewport.height
          );

        context.clearRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        const renderTask =
          page.render({
            canvas,
            canvasContext:
              context,
            viewport,
          });

        renderTaskRef.current =
          renderTask;

        try {
          await renderTask.promise;
        } catch (err) {
          if (
            err &&
            typeof err ===
              "object" &&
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

      if (
        renderTaskRef.current
      ) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }

      renderTaskRef.current =
        null;
    };
  }, [
    file,
    pageNumber,
    scale,
    pdfjs,
  ]);

  /*
   * =========================================
   * TECLADO
   * =========================================
   */

  useEffect(() => {
    function keyboard(
      event: KeyboardEvent
    ) {
      if (
        event.key ===
        "Escape"
      ) {
        onClose();
      }

      if (
        event.key ===
          "ArrowLeft" &&
        pageNumber > 1
      ) {
        onChangePage(
          pageNumber - 1
        );
      }

      if (
        event.key ===
          "ArrowRight" &&
        pageNumber <
          totalPages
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

  /*
   * =========================================
   * RENDER VISOR
   * =========================================
   */

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">

      {/* HEADER */}

      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-4">

        <div className="min-w-0">

          <p className="max-w-[70vw] truncate font-semibold">
            {file.name}
          </p>

          <p className="text-sm text-zinc-500">
            Página{" "}
            {pageNumber}{" "}
            de{" "}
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
          </strong>

          {" "}de{" "}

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
            pageNumber ===
            totalPages
          }
          className="rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800 disabled:opacity-30"
        >
          Siguiente →
        </button>

        <div className="mx-2 h-6 w-px bg-zinc-800" />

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
            setScale(
              (value) =>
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