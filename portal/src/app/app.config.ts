import { bearer } from './bearer';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { environment } from '../environments/environment';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';

import { API_ORIGIN } from './api-origin';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([bearer])),
    { provide: API_ORIGIN, useValue: new URL(environment.apiOrigin).origin },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
  ],
};
