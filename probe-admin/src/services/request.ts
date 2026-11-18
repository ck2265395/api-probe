import axios, { AxiosRequestConfig } from 'axios';

interface ApiResponse<T> {
  code: number;
  desc: string;
  data: T;
}

export async function request<T>(url: string, options?: AxiosRequestConfig): Promise<T> {
  const token = localStorage.getItem('token');
  let response;
  try {
    response = await axios.request<ApiResponse<T>>({ url, ...options, headers: { ...options?.headers, ...(token ? { token } : {}) } });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401 && !url.endsWith('/login')) {
      localStorage.removeItem('token'); window.location.assign('/login');
    }
    if (axios.isAxiosError(error) && error.response?.data && typeof error.response.data === 'object' && 'desc' in error.response.data) {
      throw new Error(String((error.response.data as ApiResponse<unknown>).desc));
    }
    throw error;
  }
  if (response.data.code !== 0) throw new Error(response.data.desc);
  return response.data.data;
}
