"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";

type ImageFile = {
  file: File;
  preview: string;
};

export default function ImagenAPdfPage() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const addImages = (files: FileList | File[]) => {
    const validFiles = Array.from(files).filter((file) =>
      ["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    const newImages = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...newImages]);
  };

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (event.target.files) {
      addImages(event.target.files);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (event.dataTransfer.files) {
      addImages(event.dataTransfer.files);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const moveImage = (index: number, direction: "up" | "down") => {
    const newImages = [...images];

    if (direction === "up" && index > 0) {
      [newImages[index - 1], newImages[index]] = [
        newImages[index],
        newImages[index - 1],
      ];
    }

    if (direction === "down" && index < newImages.length - 1) {
      [newImages[index + 1], newImages[index]] = [
        newImages[index],
        newImages[index + 1],
      ];
    }

    setImages(newImages);
  };

  const createPDF = async () => {
    if (images.length === 0) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < images.length; i++) {
        const imageData = await images[i].file.arrayBuffer();

        let image;

        if (images[i].file.type === "image/png") {
          image = await pdfDoc.embedPng(imageData);
        } else {
          image = await pdfDoc.embedJpg(imageData);
        }

        const imageWidth = image.width;
        const imageHeight = image.height;

        const maxWidth = 595;
        const maxHeight = 842;

        const scale = Math.min(
          maxWidth / imageWidth,
          maxHeight / imageHeight,
          1
        );

        const width = imageWidth * scale;
        const height = imageHeight * scale;

        const page = pdfDoc.addPage([width, height]);

        page.drawImage(image, {
          x: 0,
          y: 0,
          width,
          height,
        });

        setProgress(Math.round(((i + 1) / images.length) * 100));
      }

      const pdfBytes = await pdfDoc.save();

      const blob = new Blob([pdfBytes as BlobPart], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "imagenes-convertidas.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error al crear PDF:", error);
      alert("Ocurrió un error al crear el PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-white px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <button
            onClick={() => window.history.back()}
            className="mb-6 flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white">
                
            <span className="text-lg">←</span>
            Volver
        </button>
        {/* ENCABEZADO */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Imagen a PDF
          </h1>

          <p className="mt-2 text-zinc-400">
            Convierte una o varias imágenes en un solo archivo PDF.
          </p>
        </div>

        {/* ZONA DE CARGA */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
            isDragging
              ? "border-blue-500 bg-blue-500/10"
              : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
          }`}
        >
          <div className="text-5xl">🖼️</div>

          <h2 className="mt-4 text-xl font-semibold">
            Arrastra tus imágenes aquí
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            JPG, PNG o WEBP
          </p>

          <label className="mt-6 inline-block cursor-pointer rounded-xl bg-white px-6 py-3 font-semibold text-black transition hover:bg-zinc-200">
            Seleccionar imágenes

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {/* IMÁGENES */}
        {images.length > 0 && (
          <div className="mt-8">

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">
                  Imágenes seleccionadas
                </h2>

                <p className="text-sm text-zinc-400">
                  {images.length}{" "}
                  {images.length === 1 ? "imagen" : "imágenes"}
                </p>
              </div>

              <button
                onClick={() => {
                  images.forEach((image) =>
                    URL.revokeObjectURL(image.preview)
                  );
                  setImages([]);
                }}
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/20"
              >
                Eliminar todas
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((image, index) => (
                <div
                  key={`${image.file.name}-${index}`}
                  className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
                >
                  {/* PREVIEW */}
                  <div className="relative flex h-64 items-center justify-center bg-zinc-950 p-3">
                    <img
                      src={image.preview}
                      alt={image.file.name}
                      className="max-h-full max-w-full rounded-lg object-contain"
                    />

                    <div className="absolute left-3 top-3 rounded-lg bg-black/70 px-2 py-1 text-xs">
                      Página {index + 1}
                    </div>
                  </div>

                  {/* INFO */}
                  <div className="p-4">
                    <p
                      className="truncate text-sm font-medium"
                      title={image.file.name}
                    >
                      {image.file.name}
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      {(image.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>

                    {/* CONTROLES */}
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => moveImage(index, "up")}
                        disabled={index === 0}
                        className="flex-1 rounded-lg bg-zinc-800 py-2 text-sm transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ↑
                      </button>

                      <button
                        onClick={() => moveImage(index, "down")}
                        disabled={index === images.length - 1}
                        className="flex-1 rounded-lg bg-zinc-800 py-2 text-sm transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ↓
                      </button>

                      <button
                        onClick={() => removeImage(index)}
                        className="flex-1 rounded-lg bg-red-500/10 py-2 text-sm text-red-400 transition hover:bg-red-500/20"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* PROGRESO */}
            {isProcessing && (
              <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
                <div className="mb-2 flex justify-between text-sm">
                  <span>Creando PDF...</span>
                  <span>{progress}%</span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* BOTÓN */}
            <button
              onClick={createPDF}
              disabled={isProcessing}
              className="mt-8 w-full rounded-2xl bg-white py-4 text-lg font-bold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing
                ? `Creando PDF... ${progress}%`
                : "📄 Convertir a PDF"}
            </button>

          </div>
        )}

       
      </div>
    </main>
  );
}