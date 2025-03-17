
// (class_for_Standardizing_error_handling)

class ApiError extends Error {
    constructor(
        statusCode,
        message = 'Something Went Wrong',
        errors = [],
        stack = ''
    ) {
        supper(message) //overriding with supper
        this.statusCode = statusCode
        this.data = null
        this.message = message
        this.success = false
        this.errors = errors


        // optional(for_production_grade)

        if (stack) {
            this.stack = stack
        } else {
            Error.captureStackTrace(this, this.constructor)
        }

    }
}


export default ApiError;