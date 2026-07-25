export interface DuplicateKeyError {
  code?: number;
  keyPattern?: Record<string, unknown>;
}
