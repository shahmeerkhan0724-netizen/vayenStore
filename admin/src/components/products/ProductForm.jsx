import { useCallback, useEffect, useState } from 'react';
import { FolderPlus, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import FormInput from '../common/FormInput';
import ImageUploader from '../common/ImageUploader';
import Modal from '../common/Modal';
import {
  createCategory,
  getAllCategoriesAdmin,
} from '../../services/categoryService';
import { getApiErrorMessage } from '../../utils/errorHelpers';

const splitCommaList = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

function ProductForm({
  initialData = null,
  onSubmit,
  submitting = false,
  uploadProgress = 0,
  submitLabel = 'Save Product',
}) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState('');

  // Quick-add category modal state
  const [quickCatOpen, setQuickCatOpen] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatDesc, setQuickCatDesc] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  const [name, setName] = useState(initialData?.name || '');
  const [sku, setSku] = useState(initialData?.sku || '');
  const [category, setCategory] = useState(
    String(initialData?.category?._id || initialData?.category || '')
  );
  const [shortDescription, setShortDescription] = useState(
    initialData?.shortDescription || ''
  );
  const [description, setDescription] = useState(initialData?.description || '');
  const [price, setPrice] = useState(
    initialData?.price !== undefined ? String(initialData.price) : ''
  );
  const [discountPrice, setDiscountPrice] = useState(
    initialData?.discountPrice !== null && initialData?.discountPrice !== undefined
      ? String(initialData.discountPrice)
      : ''
  );
  const [stock, setStock] = useState(
    initialData?.stock !== undefined ? String(initialData.stock) : '0'
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    initialData?.lowStockThreshold !== undefined
      ? String(initialData.lowStockThreshold)
      : '5'
  );
  const [sizesInput, setSizesInput] = useState(
    (initialData?.variations?.sizes || []).join(', ')
  );
  const [colorsInput, setColorsInput] = useState(
    (initialData?.variations?.colors || []).join(', ')
  );
  const [tagsInput, setTagsInput] = useState((initialData?.tags || []).join(', '));
  const [specifications, setSpecifications] = useState(
    initialData?.specifications?.length
      ? initialData.specifications.map((s) => ({ key: s.key, value: s.value }))
      : []
  );

  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.isFeatured));
  const [isPublished, setIsPublished] = useState(
    initialData?.isPublished !== undefined ? Boolean(initialData.isPublished) : true
  );
  const [isAvailable, setIsAvailable] = useState(
    initialData?.isAvailable !== undefined ? Boolean(initialData.isAvailable) : true
  );

  const [existingImages, setExistingImages] = useState(initialData?.images || []);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [errors, setErrors] = useState({});

  const loadCategories = useCallback(async () => {
    setCatLoading(true);
    setCatError('');
    try {
      const { categories: list } = await getAllCategoriesAdmin({ limit: 100 });
      setCategories(list || []);
    } catch (err) {
      setCatError(getApiErrorMessage(err, 'Unable to load categories'));
    } finally {
      setCatLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadCategories();
    });
    return () => {
      cancelled = true;
    };
  }, [loadCategories]);

  const handleQuickCreateCategory = async (e) => {
    e.preventDefault();
    if (quickCatName.trim().length < 2) {
      toast.error('Category name must be at least 2 characters');
      return;
    }

    setCreatingCat(true);
    try {
      const newCat = await createCategory({
        name: quickCatName.trim(),
        description: quickCatDesc.trim(),
        isActive: true,
      });

      setCategories((prev) => [newCat, ...prev]);
      setCategory(String(newCat._id));
      setErrors((prev) => ({ ...prev, category: '' }));
      setQuickCatOpen(false);
      setQuickCatName('');
      setQuickCatDesc('');
      toast.success(`Category "${newCat.name}" created and selected`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create category'));
    } finally {
      setCreatingCat(false);
    }
  };

  const handleAddSpec = () => {
    setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleSpecChange = (index, field, val) => {
    setSpecifications((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleRemoveSpec = (index) => {
    setSpecifications((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveExistingImage = (publicId) => {
    setExistingImages((prev) => prev.filter((img) => img.publicId !== publicId));
    setRemoveImageIds((prev) =>
      prev.includes(publicId) ? prev : [...prev, publicId]
    );
  };

  const validate = () => {
    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters';
    if (sku.trim().length < 2) nextErrors.sku = 'SKU must be at least 2 characters';
    if (!category) nextErrors.category = 'Please select a category';
    if (!description.trim()) nextErrors.description = 'Description is required';

    const priceNum = Number(price);
    if (price === '' || Number.isNaN(priceNum) || priceNum < 0) {
      nextErrors.price = 'Price must be a non-negative number';
    }

    if (discountPrice !== '') {
      const discNum = Number(discountPrice);
      if (Number.isNaN(discNum) || discNum < 0) {
        nextErrors.discountPrice = 'Discount price must be non-negative';
      } else if (!Number.isNaN(priceNum) && discNum >= priceNum) {
        nextErrors.discountPrice = 'Discount price must be strictly less than regular price';
      }
    }

    const stockNum = Number(stock);
    if (stock === '' || !Number.isInteger(stockNum) || stockNum < 0) {
      nextErrors.stock = 'Stock must be a whole non-negative integer';
    }

    const lowNum = Number(lowStockThreshold);
    if (!Number.isInteger(lowNum) || lowNum < 0) {
      nextErrors.lowStockThreshold = 'Threshold must be a whole non-negative integer';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted form errors before saving');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('sku', sku.trim().toUpperCase());
    formData.append('category', category);
    formData.append('shortDescription', shortDescription.trim());
    formData.append('description', description.trim());
    formData.append('price', String(Number(price)));
    formData.append(
      'discountPrice',
      discountPrice.trim() === '' ? '' : String(Number(discountPrice))
    );
    formData.append('stock', String(Number(stock)));
    formData.append('lowStockThreshold', String(Number(lowStockThreshold)));
    formData.append('isFeatured', String(isFeatured));
    formData.append('isPublished', String(isPublished));
    formData.append('isAvailable', String(isAvailable));

    const cleanSpecs = specifications
      .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
      .filter((s) => s.key && s.value);
    formData.append('specifications', JSON.stringify(cleanSpecs));

    formData.append(
      'variations',
      JSON.stringify({
        sizes: splitCommaList(sizesInput),
        colors: splitCommaList(colorsInput),
      })
    );

    formData.append(
      'tags',
      JSON.stringify(splitCommaList(tagsInput).map((t) => t.toLowerCase()))
    );

    if (initialData && removeImageIds.length > 0) {
      formData.append('removeImageIds', JSON.stringify(removeImageIds));
    }

    newFiles.forEach((file) => {
      formData.append('images', file);
    });

    await onSubmit(formData);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main details */}
          <div className="space-y-5 lg:col-span-2">
            <div className="admin-card space-y-4 p-6">
              <h2 className="text-base font-bold text-forest">Basic Information</h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  label="Product Name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g. Linen Tailored Overshirt"
                  error={errors.name}
                />
                <FormInput
                  label="SKU"
                  required
                  value={sku}
                  onChange={(e) => {
                    setSku(e.target.value);
                    if (errors.sku) setErrors((p) => ({ ...p, sku: '' }));
                  }}
                  placeholder="e.g. VYN-LIN-001"
                  error={errors.sku}
                />
              </div>

              {initialData?.slug && (
                <FormInput
                  label="URL Slug (auto-generated)"
                  value={initialData.slug}
                  disabled
                  className="bg-cream-light text-charcoal/65"
                />
              )}

              <FormInput
                label="Short Description"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief highlight shown in listings"
              />

              <FormInput
                label="Full Description"
                as="textarea"
                rows={5}
                required
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((p) => ({ ...p, description: '' }));
                  }
                }}
                placeholder="Detailed product story, materials, and care instructions"
                error={errors.description}
              />
            </div>

            <div className="admin-card space-y-4 p-6">
              <h2 className="text-base font-bold text-forest">Product Images</h2>
              <ImageUploader
                multiple
                maxFiles={8}
                label="Gallery Images"
                files={newFiles}
                onFilesChange={setNewFiles}
                existingImages={existingImages}
                onRemoveExisting={
                  initialData ? handleRemoveExistingImage : undefined
                }
              />
              {submitting && uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-forest">
                    <span>Uploading to server...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full bg-forest transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="admin-card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-forest">Specifications</h2>
                  <p className="text-xs text-charcoal/60">
                    Material, dimensions, weight, or origin details.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleAddSpec}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Spec
                </Button>
              </div>

              {specifications.length === 0 ? (
                <p className="text-xs text-charcoal/55">
                  No specifications added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {specifications.map((spec, idx) => (
                    <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={spec.key}
                        onChange={(e) =>
                          handleSpecChange(idx, 'key', e.target.value)
                        }
                        placeholder="Attribute (e.g. Fabric)"
                        className="flex-1 rounded-xl border border-sand/80 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) =>
                          handleSpecChange(idx, 'value', e.target.value)
                        }
                        placeholder="Value (e.g. 100% Organic Linen)"
                        className="flex-1 rounded-xl border border-sand/80 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSpec(idx)}
                        aria-label="Remove specification"
                        className="inline-flex items-center justify-center rounded-xl border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar pricing, inventory & visibility */}
          <div className="space-y-5">
            <div className="admin-card space-y-4 p-6">
              <h2 className="text-base font-bold text-forest">Pricing & Stock</h2>
              <FormInput
                label="Regular Price"
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (errors.price) setErrors((p) => ({ ...p, price: '' }));
                }}
                error={errors.price}
              />
              <FormInput
                label="Discount Price (optional)"
                type="number"
                step="0.01"
                min="0"
                value={discountPrice}
                onChange={(e) => {
                  setDiscountPrice(e.target.value);
                  if (errors.discountPrice) {
                    setErrors((p) => ({ ...p, discountPrice: '' }));
                  }
                }}
                hint="Must be lower than regular price"
                error={errors.discountPrice}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  label="Stock Qty"
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={stock}
                  onChange={(e) => {
                    setStock(e.target.value);
                    if (errors.stock) setErrors((p) => ({ ...p, stock: '' }));
                  }}
                  error={errors.stock}
                />
                <FormInput
                  label="Low-Stock Alert"
                  type="number"
                  step="1"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                  error={errors.lowStockThreshold}
                />
              </div>
            </div>

            <div className="admin-card space-y-4 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-forest">Organization</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={loadCategories}
                    disabled={catLoading}
                    title="Refresh categories"
                    aria-label="Refresh categories"
                    className="rounded-lg border border-sand/70 p-1.5 text-charcoal/70 hover:bg-cream hover:text-forest disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${catLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickCatOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-forest/30 bg-cream-light px-2.5 py-1 text-xs font-semibold text-forest hover:bg-cream cursor-pointer"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    New Category
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <FormInput
                  label="Category"
                  as="select"
                  required
                  disabled={catLoading}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    if (errors.category) {
                      setErrors((p) => ({ ...p, category: '' }));
                    }
                  }}
                  error={errors.category || catError}
                >
                  <option value="">
                    {catLoading
                      ? 'Loading categories...'
                      : categories.length === 0
                      ? 'No categories found — create one first'
                      : 'Select a category'}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={String(cat._id)}>
                      {cat.name} {!cat.isActive ? '(Inactive)' : ''}
                    </option>
                  ))}
                </FormInput>

                {!catLoading && !catError && categories.length === 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    No categories exist in your store yet. Click{' '}
                    <button
                      type="button"
                      onClick={() => setQuickCatOpen(true)}
                      className="font-bold text-forest underline cursor-pointer"
                    >
                      New Category
                    </button>{' '}
                    to create one right now.
                  </div>
                )}

                {catError && (
                  <button
                    type="button"
                    onClick={loadCategories}
                    className="text-xs font-semibold text-forest underline cursor-pointer"
                  >
                    Retry loading categories
                  </button>
                )}
              </div>

              <FormInput
                label="Sizes (comma-separated)"
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                placeholder="S, M, L, XL"
              />
              <FormInput
                label="Colors (comma-separated)"
                value={colorsInput}
                onChange={(e) => setColorsInput(e.target.value)}
                placeholder="Forest Green, Cream, Sand"
              />
              <FormInput
                label="Tags (comma-separated)"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="linen, summer, essentials"
              />
            </div>

            <div className="admin-card space-y-3 p-6">
              <h2 className="text-base font-bold text-forest">Visibility</h2>

              <label className="flex items-center justify-between rounded-xl border border-sand/50 px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-medium text-charcoal">Published</span>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-sand/50 px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-medium text-charcoal">
                  Available for Purchase
                </span>
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-sand/50 px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-medium text-charcoal">
                  Featured Product
                </span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button type="submit" size="lg" fullWidth loading={submitting}>
                {submitLabel}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                onClick={() => navigate('/products')}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>

      <Modal
        isOpen={quickCatOpen}
        onClose={() => setQuickCatOpen(false)}
        title="Quick Add Category"
        subtitle="Create an active category and select it for this product."
        size="sm"
      >
        <form onSubmit={handleQuickCreateCategory} className="space-y-4">
          <FormInput
            label="Category Name"
            required
            value={quickCatName}
            onChange={(e) => setQuickCatName(e.target.value)}
            placeholder="e.g. Outerwear"
          />
          <FormInput
            label="Description (optional)"
            as="textarea"
            rows={3}
            value={quickCatDesc}
            onChange={(e) => setQuickCatDesc(e.target.value)}
            placeholder="Brief description of this category"
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuickCatOpen(false)}
              disabled={creatingCat}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={creatingCat}>
              Create & Select
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default ProductForm;
