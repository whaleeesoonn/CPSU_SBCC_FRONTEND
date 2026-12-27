import axios from 'axios'

// The session lives in an HttpOnly cookie set by the server. No token is kept in JavaScript.
const apiClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    // CSRF defense: the server rejects state-changing requests without this header.
    'X-Requested-With': 'XMLHttpRequest',
  },
})

export default apiClient
