import { useCallback, useEffect, useState } from 'react';
import { Edit, FolderTree, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import FormInput from '../components/common/FormInput';
import ImageUploader from '../components/common/ImageUploader';
import ErrorState from '../components/common/ErrorState';
import {
  createCategory,
  deleteCategory,
  getAllCategoriesAdmin,
  toggleCategoryStatus,
  updateCategory,
} from '../services/categoryService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function Categories() {
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [imageFiles, setImageFiles] = useState([]);
  const [existingImage, setExistingImage] = useState([]);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.isActive = statusFilter;

      const res = await getAllCategoriesAdmin(params);
      setCategories(res.categories || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load categories'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchCategories();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchCategories]);

  const openCreateModal = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setSortOrder('0');
    setIsActive(true);
    setImageFiles([]);
    setExistingImage([]);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCat(cat);
    setName(cat.name || '');
    setDescription(cat.description || '');
    setSortOrder(String(cat.sortOrder ?? 0));
    setIsActive(Boolean(cat.isActive));
    setImageFiles([]);
    setExistingImage(cat.image?.url ? [{ publicId: cat.image.publicId, url: cat.image.url }] : []);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Category name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('description', description.trim());
      formData.append('sortOrder', String(Math.max(0, Number(sortOrder) || 0)));
      formData.append('isActive', String(isActive));

      if (imageFiles[0]) {
        formData.append('image', imageFiles[0]);
      } else if (editingCat && removeImage) {
        formData.append('removeImage', 'true');
      }

      if (editingCat) {
        await updateCategory(editingCat._id, formData);
        toast.success('Category updated successfully');
      } else {
        await createCategory(formData);
        toast.success('Category created successfully');
      }

      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save category'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      const updated = await toggleCategoryStatus(cat._id, !cat.isActive);
      setCategories((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c))
      );
      toast.success(
        updated.isActive ? 'Category activated' : 'Category deactivated'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update category status'));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget._id);
      toast.success('Category deleted successfully');
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete category'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Category',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.image?.url ? (
            <img
              src={row.image.url}
              alt={row.name}
              className="h-11 w-11 shrink-0 rounded-xl object-cover border border-sand/50"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream text-forest">
              <FolderTree className="h-5 w-5" />
            </div>
          )}
          <div>
            <p className="font-semibold text-charcoal">{row.name}</p>
            <p className="text-xs text-charcoal/55">/{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <p className="max-w-xs truncate text-xs text-charcoal/75">
          {row.description || '—'}
        </p>
      ),
    },
    {
      key: 'sortOrder',
      label: 'Order',
      render: (row) => <span className="text-xs font-semibold">{row.sortOrder ?? 0}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(row)}
          className="cursor-pointer"
          title="Click to toggle status"
        >
          <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            aria-label={`Edit ${row.name}`}
            className="rounded-lg border border-sand/70 p-1.5 text-forest hover:bg-cream cursor-pointer"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.name}`}
            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Category Management"
        description="Organize your catalog into structured collections."
        actions={
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        }
      />

      <div className="admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search categories..."
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          allLabel="All Statuses"
          options={[
            { value: 'true', label: 'Active Only' },
            { value: 'false', label: 'Inactive Only' },
          ]}
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchCategories} />
      ) : (
        <DataTable
          columns={columns}
          data={categories}
          loading={loading}
          emptyTitle="No categories yet"
          emptyDescription="Create your first product category to organize the store."
          pagination={meta}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
        subtitle={
          editingCat
            ? `Slug: /${editingCat.slug}`
            : 'Unique URL slug is generated automatically.'
        }
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <FormInput
            label="Category Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Outerwear"
          />

          <FormInput
            label="Description"
            as="textarea"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of this category"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Sort Order"
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
            <div className="flex items-end">
              <label className="flex w-full items-center justify-between rounded-xl border border-sand/80 px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-medium text-charcoal">Active</span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
              </label>
            </div>
          </div>

          <ImageUploader
            multiple={false}
            label="Category Image"
            files={imageFiles}
            onFilesChange={(next) => {
              setImageFiles(next);
              if (next.length > 0) setRemoveImage(false);
            }}
            existingImages={existingImage}
            onRemoveExisting={() => {
              setExistingImage([]);
              setRemoveImage(true);
            }}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingCat ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}"? Categories currently assigned to products cannot be deleted until products are reassigned.`}
        confirmLabel="Delete Category"
      />
    </div>
  );
}

export default Categories;
