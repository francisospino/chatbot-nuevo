function errorHandler(err, req, res, next) {

    console.error("Error:", {
        message: err.message,
        path: req.originalUrl,
        method: req.method
    });

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || 500;

    return res.status(statusCode).json({

        error: statusCode === 500
            ? "Error interno del servidor"
            : err.message

    });

}

module.exports = errorHandler;