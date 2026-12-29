import axios from 'axios';
export const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
export const api = axios.create({baseURL:backendUrl,timeout:40000});
export const auth = token => ({headers:{Authorization:'Bearer '+token}});
export function errorMessage(error) {
  return error.response?.data?.message || (error.code === 'ECONNABORTED' ? 'The server took too long. Please retry.' : 'Unable to connect. Please try again.');
}
