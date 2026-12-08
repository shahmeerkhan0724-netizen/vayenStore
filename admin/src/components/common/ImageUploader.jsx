import { useEffect, useMemo } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function ImageUploader({
  files = [],
  onFilesChange,
  existingImages = [],
  onRemoveExisting,
  multiple = false,
  maxFiles = 8,
  label = 'Images',
  hint = 'JPEG, PNG, WebP, or GIF up to 5 MB each.',
}) {
  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    const validFiles = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`${file.name}: unsupported image format`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error(`${file.name}: exceeds 5 MB limit`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    if (!multiple) {
      onFilesChange([validFiles[0]]);
      return;
    }

    const availableSlots = Math.max(0, maxFiles - existingImages.length - files.length);
    if (availableSlots <= 0) {
      toast.error(`Maximum of ${maxFiles} images allowed`);
      return;
    }

    const next = [...files, ...validFiles.slice(0, availableSlots)];
    if (validFiles.length > availableSlots) {
      toast.error(`Only ${availableSlots} more image(s) can be added`);
    }
    onFilesChange(next);
  };

  const removeNewFile = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  const totalCount = existingImages.length + files.length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
          {label}
          {multiple && (
            <span className="ml-2 font-normal text-charcoal/55">
              ({totalCount}/{maxFiles})
            </span>
          )}
        </label>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sand bg-cream-light/70 px-4 py-7 text-center transition hover:border-forest hover:bg-cream">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pure-white text-forest shadow-xs">
          <ImagePlus className="h-5 w-5" />
        </div>
        <p className="mt-2.5 text-sm font-semibold text-forest">
          Click to select {multiple ? 'images' : 'an image'}
        </p>
        <p className="mt-0.5 text-xs text-charcoal/60">{hint}</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple={multiple}
          onChange={handleSelect}
          className="sr-only"
        />
      </label>

      {(existingImages.length > 0 || previews.length > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {existingImages.map((img) => (
            <div
              key={img.publicId || img.url}
              className="group relative overflow-hidden rounded-xl border border-sand/60 bg-pure-white"
            >
              <img
                src={img.url}
                alt={img.alt || 'Existing asset'}
                className="aspect-square w-full object-cover"
              />
              {onRemoveExisting && (
                <button
                  type="button"
                  onClick={() => onRemoveExisting(img.publicId)}
                  aria-label="Remove existing image"
                  className="absolute right-2 top-2 rounded-lg bg-pure-white/90 p-1.5 text-red-700 shadow-xs hover:bg-red-700 hover:text-pure-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="block truncate bg-cream-light px-2 py-1 text-[10px] font-medium text-charcoal/70">
                Saved
              </span>
            </div>
          ))}

          {previews.map((item, idx) => (
            <div
              key={`${item.file.name}-${idx}`}
              className="group relative overflow-hidden rounded-xl border border-forest/30 bg-pure-white"
            >
              <img
                src={item.url}
                alt={item.file.name}
                className="aspect-square w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeNewFile(idx)}
                aria-label="Remove selected image"
                className="absolute right-2 top-2 rounded-lg bg-pure-white/90 p-1.5 text-red-700 shadow-xs hover:bg-red-700 hover:text-pure-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <span className="block truncate bg-forest/10 px-2 py-1 text-[10px] font-medium text-forest">
                New: {item.file.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ImageUploader;
