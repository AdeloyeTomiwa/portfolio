"""Domain errors raised by services. app.main maps them to HTTP responses."""


class ServiceError(Exception):
    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class NotFoundError(ServiceError):
    """-> 404"""


class ConflictError(ServiceError):
    """-> 409 (unique constraint, e.g. duplicate slug)"""


class InvalidDataError(ServiceError):
    """-> 422 (data that passes the schema but breaks a rule against stored state)"""


class UnsupportedFileError(ServiceError):
    """-> 415 (file type not allowed, or bytes do not match the extension)"""


class FileTooLargeError(ServiceError):
    """-> 413"""


class StorageError(ServiceError):
    """-> 502 (the storage provider rejected the upload or did not answer)"""
