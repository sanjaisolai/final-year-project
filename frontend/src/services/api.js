const API_BASE_URL = 'http://localhost:8000';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json() : null;

  if (!response.ok) {
    const backendMessage = body?.detail || body?.message;
    const message = backendMessage || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = body;
    throw error;
  }

  return body;
}

export async function signup(data) {
  return request('/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function login(data) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function addCreationId(data) {
  return request('/add-creation-id', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCreationIds(data) {
  return request('/get-creation-ids', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createLicenseListing(data) {
  return request('/create-license-listing', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMyIssuedLicenses(data) {
  return request('/my-issued-licenses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateListing(data) {
  return request('/update-license-listing', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deactivateListing(data) {
  return request('/deactivate-listing', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function activateListing(data) {
  return request('/activate-listing', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMarketplaceListings(excludeAadhaar) {
  const params = new URLSearchParams();
  if (excludeAadhaar) {
    params.set('exclude_aadhaar', excludeAadhaar);
  }

  const query = params.toString();
  const path = query ? `/marketplace-listings?${query}` : '/marketplace-listings';

  return request(path, {
    method: 'GET',
  });
}

export async function buyLicense(data) {
  return request('/buy-license', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getPurchasedLicenses(data) {
  return request('/my-purchased-licenses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
