import { Helmet } from 'react-helmet-async';

function PageMeta({
  title,
  description = 'VAYEN STORE — Modern luxury essentials crafted with refined materials and timeless design.',
}) {
  const fullTitle = title ? `${title} | VAYEN STORE` : 'VAYEN STORE';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
    </Helmet>
  );
}

export default PageMeta;
