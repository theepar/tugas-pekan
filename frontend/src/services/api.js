import axios from "axios";

const AUTH_TOKEN_KEY = "pustaka_auth_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 10000,
});

export const authApi = {
  getToken: () => sessionStorage.getItem(AUTH_TOKEN_KEY) || "",
  clearToken: () => sessionStorage.removeItem(AUTH_TOKEN_KEY),
  login: async (username, password) => {
    const response = await api.post("/auth/login", { username, password });
    const token = response.data?.accessToken || "";
    if (token) {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    }
    return response.data;
  },
};

export const aiApi = {
  parseBook: (text) => {
    const token = authApi.getToken();
    return api
      .post(
        "/ai/parse-book",
        { text },
        {
          timeout: 20000,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      )
      .then((response) => response.data);
  },
};

export const booksApi = {
  list: (signal) =>
    api.get("/books", { signal }).then((response) => response.data),
  create: (book) => api.post("/books", book).then((response) => response.data),
  update: (id, book) =>
    api.put(`/books/${id}`, book).then((response) => response.data),
  remove: (id) => api.delete(`/books/${id}`),
};

export function apiError(error) {
  if (axios.isCancel(error)) return "";
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(" ");
  return (
    message ||
    "API belum dapat dihubungi. Pastikan backend dan database berjalan."
  );
}
