import { HttpInterceptorFn } from '@angular/common/http';

export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('http://localhost:8080/api/') || request.url.endsWith('/api/auth/login')) {
    return next(request);
  }

  const token = localStorage.getItem('biblioteca_token');
  if (!token) return next(request);

  return next(request.clone({
    setHeaders: { Authorization: 'Bearer ' + token }
  }));
};