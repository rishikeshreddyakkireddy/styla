"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Pencil, Eye, EyeOff, TrendingUp, Loader2, Trash2, Upload, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import type { Style } from "@/lib/db/schema";

// Compress and resize image to max 400x500, JPEG 80% — keeps base64 small
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX_W = 400;
      const MAX_H = 500;
      let { width, height } = img;
      if (width > MAX_W || height > MAX_H) {
        const ratio = Math.min(MAX_W / width, MAX_H / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function StylesAdminClient({ styles: initialStyles }: { styles: Style[] }) {
  const [styles, setStyles] = useState(initialStyles);
  const [editingStyle, setEditingStyle] = useState<Style | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: "", description: "", category: "", sampleImageUrl: "",
    hiddenPrompt: "", negativePrompt: "", provider: "stability",
    creditCost: 1, sortOrder: 0,
  });

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setImageLoading(true);
    try {
      const dataUrl = await compressImage(file);
      setForm((prev) => ({ ...prev, sampleImageUrl: dataUrl }));
    } catch {
      toast.error("Failed to process image");
    } finally {
      setImageLoading(false);
    }
  }

  function openCreate() {
    setEditingStyle(null);
    setForm({ name: "", description: "", category: "", sampleImageUrl: "", hiddenPrompt: "", negativePrompt: "", provider: "stability", creditCost: 1, sortOrder: 0 });
    setIsOpen(true);
  }

  function openEdit(style: Style) {
    setEditingStyle(style);
    setForm({
      name: style.name, description: style.description ?? "", category: style.category,
      sampleImageUrl: style.sampleImageUrl, hiddenPrompt: style.hiddenPrompt,
      negativePrompt: style.negativePrompt ?? "", provider: style.provider,
      creditCost: style.creditCost, sortOrder: style.sortOrder,
    });
    setIsOpen(true);
  }

  async function handleSave() {
    if (!form.sampleImageUrl) {
      toast.error("Please upload a sample image");
      return;
    }
    setIsSaving(true);
    try {
      const url = editingStyle ? `/api/styles/${editingStyle.id}` : "/api/styles";
      const method = editingStyle ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok) throw new Error((await res.json()).error);
      const saved = await res.json();
      setStyles((prev) =>
        editingStyle ? prev.map((s) => s.id === saved.id ? saved : s) : [saved, ...prev]
      );
      setIsOpen(false);
      toast.success(editingStyle ? "Style updated" : "Style created");
    } catch (err) {
      toast.error("Save failed", { description: String(err) });
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(style: Style) {
    const res = await fetch(`/api/styles/${style.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !style.isActive }),
    });
    if (res.ok) {
      const updated = await res.json();
      setStyles((prev) => prev.map((s) => s.id === updated.id ? updated : s));
    }
  }

  async function toggleTrending(style: Style) {
    const res = await fetch(`/api/styles/${style.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isTrending: !style.isTrending }),
    });
    if (res.ok) {
      const updated = await res.json();
      setStyles((prev) => prev.map((s) => s.id === updated.id ? updated : s));
    }
  }

  async function handleDelete(style: Style) {
    if (!confirm(`Delete "${style.name}"? It will be hidden from users.`)) return;
    const res = await fetch(`/api/styles/${style.id}`, { method: "DELETE" });
    if (res.ok) {
      setStyles((prev) => prev.map((s) => s.id === style.id ? { ...s, isActive: false } : s));
      toast.success("Style deactivated");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Style Catalog</h1>
          <p className="text-zinc-400 mt-1">{styles.length} styles total</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="w-4 h-4" /> New Style
          </Button>
        </DialogTrigger>
          <DialogContent className="bg-zinc-950 border-zinc-800 max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white">{editingStyle ? "Edit Style" : "Create Style"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="space-y-2">
                <Label className="text-zinc-300">Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Anime Portrait" className="bg-zinc-900 border-zinc-700 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300">Category *</Label>
                <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Anime" className="bg-zinc-900 border-zinc-700 text-white" />
              </div>

              {/* Sample image upload */}
              <div className="col-span-2 space-y-2">
                <Label className="text-zinc-300">Sample Image * <span className="text-zinc-500 font-normal">(shown in gallery — compressed to JPEG)</span></Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageFile}
                />
                {form.sampleImageUrl ? (
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.sampleImageUrl}
                      alt="Sample preview"
                      className="w-20 h-24 object-cover rounded-lg border border-zinc-700"
                    />
                    <div className="space-y-2">
                      <p className="text-xs text-zinc-400">
                        {Math.round(form.sampleImageUrl.length * 0.75 / 1024)}KB stored
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="border-zinc-700 text-zinc-300 gap-2"
                      >
                        <Upload className="w-3 h-3" /> Replace image
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={imageLoading}
                    className="w-full h-28 rounded-xl border-2 border-dashed border-zinc-700 hover:border-zinc-500 flex flex-col items-center justify-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors disabled:opacity-50"
                  >
                    {imageLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <ImageIcon className="w-5 h-5" />
                        <span className="text-sm">Click to upload sample image</span>
                        <span className="text-xs">JPG, PNG, WEBP · Max 10MB</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="col-span-2 space-y-2">
                <Label className="text-zinc-300">Hidden Prompt * <span className="text-zinc-500 font-normal">(never shown to users)</span></Label>
                <Textarea value={form.hiddenPrompt} onChange={(e) => setForm({ ...form, hiddenPrompt: e.target.value })} placeholder="anime style portrait, vibrant colors, detailed linework..." rows={3} className="bg-zinc-900 border-zinc-700 text-white resize-none" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="text-zinc-300">Negative Prompt</Label>
                <Textarea value={form.negativePrompt} onChange={(e) => setForm({ ...form, negativePrompt: e.target.value })} placeholder="blurry, low quality, distorted..." rows={2} className="bg-zinc-900 border-zinc-700 text-white resize-none" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300">Provider</Label>
                <select value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className="w-full h-9 rounded-md border border-zinc-700 bg-zinc-900 text-white px-3 text-sm">
                  <option value="stability">Stability AI</option>
                  <option value="falai">fal.ai SDXL</option>
                  <option value="gemini">Gemini Imagen 4</option>
                  <option value="openai">OpenAI GPT-Image</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300">Credit Cost</Label>
                <Input type="number" min={1} value={form.creditCost} onChange={(e) => setForm({ ...form, creditCost: parseInt(e.target.value) || 1 })} className="bg-zinc-900 border-zinc-700 text-white" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="text-zinc-300">Description</Label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Transform your photo into..." className="bg-zinc-900 border-zinc-700 text-white" />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <Button onClick={handleSave} disabled={isSaving} className="flex-1">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingStyle ? "Save Changes" : "Create Style")}
              </Button>
              <Button variant="outline" onClick={() => setIsOpen(false)} className="border-zinc-700">Cancel</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
        <div className="divide-y divide-zinc-800">
          {styles.map((style) => (
            <div key={style.id} className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-zinc-800 overflow-hidden flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={style.sampleImageUrl} alt={style.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{style.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">{style.category}</Badge>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400 capitalize">{style.provider}</Badge>
                    <span className="text-xs text-zinc-500">{style.creditCost} cr · {style.totalGenerations} gen</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleTrending(style)} className={`p-1.5 rounded-lg transition-colors ${style.isTrending ? "text-orange-400 bg-orange-400/10" : "text-zinc-600 hover:text-zinc-400"}`}>
                  <TrendingUp className="w-4 h-4" />
                </button>
                <button onClick={() => toggleActive(style)} className={`p-1.5 rounded-lg transition-colors ${style.isActive ? "text-emerald-400 bg-emerald-400/10" : "text-zinc-600 hover:text-zinc-400"}`}>
                  {style.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button onClick={() => openEdit(style)} className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(style)} className="p-1.5 rounded-lg text-zinc-600 hover:text-red-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {styles.length === 0 && (
            <div className="text-center py-10 text-zinc-500">No styles yet. Create your first one.</div>
          )}
        </div>
      </div>
    </div>
  );
}


