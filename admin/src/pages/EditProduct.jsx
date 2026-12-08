import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import ProductForm from '../components/products/ProductForm';
import { getProductByIdAdmin, updateProduct } from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const doc = await getProductByIdAdmin(id);
      setProduct(doc);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load product details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadProduct();
    });
    return () => {
      cancelled = true;
    };
  }, [loadProduct]);

  const handleUpdate = async (formData) => {
    setSubmitting(true);
    setUploadProgress(0);
    try {
      await updateProduct(id, formData, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      toast.success('Product updated successfully');
      navigate('/products');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update product'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Product"
        description={product ? `Updating ${product.name}` : 'Modify product details'}
        actions={
          <Link
            to="/products"
            className="inline-flex items-center gap-2 rounded-xl border border-sand bg-pure-white px-4 py-2 text-xs font-semibold text-forest hover:bg-cream"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner message="Loading product details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProduct} />
      ) : (
        <ProductForm
          initialData={product}
          onSubmit={handleUpdate}
          submitting={submitting}
          uploadProgress={uploadProgress}
          submitLabel="Save Changes"
        />
      )}
    </div>
  );
}

export default EditProduct;
