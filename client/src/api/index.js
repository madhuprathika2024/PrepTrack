
import api from './client';

// Authentication APIs
export const authApi = {
  register: (payload) =>
    api.post('/auth/register', payload).then((r) => r.data),

  login: (payload) =>
    api.post('/auth/login', payload).then((r) => r.data),

  getMe: () =>
    api.get('/auth/me').then((r) => r.data),

  logout: () =>
    api.post('/auth/logout').then((r) => r.data),
};

export const problemsApi = {
  getAll: (params = {}) => api.get('/problems', { params }).then((r) => r.data),
  getStats: () => api.get('/problems/stats').then((r) => r.data),
  create: (payload) => api.post('/problems', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/problems/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/problems/${id}`).then((r) => r.data),
};

export const jobsApi = {
  getAll: (params = {}) => api.get('/jobs', { params }).then((r) => r.data),
  getStats: () => api.get('/jobs/stats').then((r) => r.data),
  create: (payload) => api.post('/jobs', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
};

export const tasksApi = {
  getAll: (params = {}) => api.get('/tasks', { params }).then((r) => r.data),
  getStats: () => api.get('/tasks/stats').then((r) => r.data),
  create: (payload) => api.post('/tasks', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/tasks/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/tasks/${id}`).then((r) => r.data),
};

export const questionsApi = {
  getAll: (params = {}) => api.get('/questions', { params }).then((r) => r.data),
  getStats: () => api.get('/questions/stats').then((r) => r.data),
  create: (payload) => api.post('/questions', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/questions/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/questions/${id}`).then((r) => r.data),
};

export const notesApi = {
  getAll: (params = {}) => api.get('/notes', { params }).then((r) => r.data),
  create: (payload) => api.post('/notes', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/notes/${id}`, payload).then((r) => r.data),
  reorder: (orderedIds) => api.put('/notes/reorder', { orderedIds }).then((r) => r.data),
  remove: (id) => api.delete(`/notes/${id}`).then((r) => r.data),
};

export const resumesApi = {
  getAll: (params = {}) => api.get('/resumes', { params }).then((r) => r.data),
  create: (payload) => api.post('/resumes', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/resumes/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/resumes/${id}`).then((r) => r.data),

  // Secure authenticated resume download
  download: (id) =>
    api.get(`/resumes/${id}/download`, {
      responseType: 'blob',
    }),
};

export const analyticsApi = {
  getOverview: () => api.get('/analytics/overview').then((r) => r.data),
};
