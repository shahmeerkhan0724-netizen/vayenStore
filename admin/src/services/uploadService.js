import api from './api';

export const uploadSingleImage = async (file, folder = 'general') => {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post('/uploads/single', formData, {
    params: { folder },
  });
  return data.data.image;
};

export const uploadMultipleImages = async (files, folder = 'products') => {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  const { data } = await api.post('/uploads/multiple', formData, {
    params: { folder },
  });
  return data.data.images;
};

export const deleteUploadedImage = async (publicId) => {
  const { data } = await api.delete('/uploads', {
    data: { publicId },
  });
  return data.data.result;
};
