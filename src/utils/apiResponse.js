class ApiResponse {
    static success(res, statusCode = 200, message = "Success", data = {}) {
        return res.status(statusCode).json({
            success: true,
            statusCode,
            message,
            data,
        });
    }

    static error(res, statusCode = 500, message = "Something went wrong", errors = {}) {
        return res.status(statusCode).json({
            success: false,
            statusCode,
            message,
            errors,
        });
    }
}

export default ApiResponse;
