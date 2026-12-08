import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import ProductForm from '../components/products/ProductForm';
import { createProduct } from '../services/productService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function AddProduct() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleCreate = async (formData) => {
    setSubmitting(true);
    setUploadProgress(0);
    try {
      await createProduct(formData, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      toast.success('Product created successfully');
      navigate('/products');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create product'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add New Product"
        description="Create a new item in your VAYEN STORE catalog."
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

      <ProductForm
        onSubmit={handleCreate}
        submitting={submitting}
        uploadProgress={uploadProgress}
        submitLabel="Create Product"
      />
    </div>
  );
}

export default AddProduct;
