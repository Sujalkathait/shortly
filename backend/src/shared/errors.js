/** Base application error carrying an HTTP status code (Open/Closed principle). */
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.name = this.constructor.name
    this.statusCode = statusCode
  }
}

export class ValidationError extends AppError {
  constructor(message) { super(400, message) }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Please log in again.') { super(401, message) }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found.') { super(404, message) }
}

export class ConflictError extends AppError {
  constructor(message) { super(409, message) }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many attempts. Try again in a few minutes.') { super(429, message) }
}
