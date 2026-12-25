const DEFAULT_BACKEND_URL = 'http://localhost:8080';

export function getBackendApiBaseUrl() {
  const configuredUrl = process.env.BACKEND_API_URL?.trim() || DEFAULT_BACKEND_URL;
  let backendUrl: URL;

  try {
    backendUrl = new URL(configuredUrl);
  } catch {
    throw new Error(
      'BACKEND_API_URL must be an absolute backend origin, such as http://localhost:8080'
    );
  }

  if (
    !['http:', 'https:'].includes(backendUrl.protocol) ||
    backendUrl.pathname !== '/' ||
    backendUrl.search ||
    backendUrl.hash
  ) {
    throw new Error(
      'BACKEND_API_URL must contain only the backend origin, without a path or query'
    );
  }

  return backendUrl.origin;
}
