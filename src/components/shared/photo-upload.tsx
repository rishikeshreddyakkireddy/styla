"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import Image from "next/image";
import { Upload, X, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PhotoUploadProps {
  onUpload: (base64: string, preview: string) => void;
  onRemove: () => void;
  preview: string | null;
  disabled?: boolean;
}

export function PhotoUpload({ onUpload, onRemove, preview, disabled }: PhotoUploadProps) {
  const [dragActive, setDragActive] = useState(false);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const base64 = dataUrl.split(",")[1];
        onUpload(base64, dataUrl);
      };
      reader.readAsDataURL(file);
    },
    [onUpload]
  );

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    onDropAccepted: () => setDragActive(false),
  });

  if (preview) {
    return (
      <div className="relative rounded-2xl overflow-hidden border-2 border-zinc-700 aspect-[3/4]">
        <Image src={preview} alt="Your photo" fill className="object-cover" />
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/80 hover:bg-black flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4 text-white" />
        </button>
        <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
          <p className="text-xs text-zinc-300 text-center">Your photo</p>
        </div>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all",
        dragActive
          ? "border-violet-500 bg-violet-500/10"
          : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-900/50",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3 text-center px-4">
        <div className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
          dragActive ? "bg-violet-500/20" : "bg-zinc-800"
        )}>
          {dragActive ? (
            <ImageIcon className="w-6 h-6 text-violet-400" />
          ) : (
            <Upload className="w-6 h-6 text-zinc-400" />
          )}
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-300">
            {dragActive ? "Drop your photo" : "Upload your photo"}
          </p>
          <p className="text-xs text-zinc-500 mt-1">JPG, PNG or WEBP · Max 10MB</p>
        </div>
      </div>
    </div>
  );
}
