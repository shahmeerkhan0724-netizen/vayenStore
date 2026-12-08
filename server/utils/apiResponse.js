/**
 * Send a standardized JSON success response.
 *
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number} [options.statusCode=200]
 * @param {string} [options.message='Success']
 * @param {*} [options.data={}]
 * @param {object} [options.meta]
 * @returns {import('express').Response}
 */
export const sendSuccess = (
  res,
  { statusCode = 200, message = 'Success', data = {}, meta } = {}
) => {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};

export default sendSuccess;
