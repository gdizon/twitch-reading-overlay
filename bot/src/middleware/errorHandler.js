export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid request body.",
    });
  }

  const status = error.status ?? error.statusCode;

  if (
    Number.isInteger(status) &&
    status >= 400 &&
    status < 500
  ) {
    return res.status(status).json({
      success: false,
      message: "Invalid request.",
    });
  }

  console.error("[API Error]", error.message);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
}