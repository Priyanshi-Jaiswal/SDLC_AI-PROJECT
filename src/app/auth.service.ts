// import { Injectable } from '@angular/core';
// import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
// import { Router } from '@angular/router';
// import { Observable, tap, throwError } from 'rxjs'; 
// import { jwtDecode } from 'jwt-decode';
// import { ROLES, ROLE_PERMISSIONS } from './role-mapping.config';
// @Injectable({
//   providedIn: 'root'
// })
// export class AuthService {
//   private keycloakBase = 'http://10.1.0.7:8080/realms';
//   private clientId = 'sdlc-client';

//   constructor(private http: HttpClient, private router: Router) {}

//   login(username: string, password: string, realm: string): Observable<any> {
//     const tokenUrl = `${this.keycloakBase}/${realm}/protocol/openid-connect/token`;

//     const body = new HttpParams()
//       .set('client_id', this.clientId)
//       .set('grant_type', 'password')
//       .set('username', username)
//       .set('password', password);

//     const headers = new HttpHeaders({
//       'Content-Type': 'application/x-www-form-urlencoded'
//     });

//     return this.http.post(tokenUrl, body.toString(), { headers }).pipe(
//       tap((response: any) => {
//         if (response.access_token) {
//           localStorage.setItem('access_token', response.access_token);
//           localStorage.setItem('refresh_token', response.refresh_token);
//           sessionStorage.setItem('user', username);
//           sessionStorage.setItem('currentRealm', realm); 
//         }
//       })
//     );
//   }

//   /**
//    * 2. REFRESH TOKEN: Called by Interceptor when 401 occurs.
//    * Uses 'grant_type=refresh_token' to get a new access token without user input.
//    */
//   refreshToken(): Observable<any> {
//     const refreshToken = localStorage.getItem('refresh_token');
//     const realm = sessionStorage.getItem('currentRealm'); // We need the realm to know WHICH URL to hit

//     if (!refreshToken || !realm) {
//       // If we don't have these, we can't refresh. Force logout.
//       this.logout();
//       return throwError(() => 'No refresh token or realm found');
//     }

//     const tokenUrl = `${this.keycloakBase}/${realm}/protocol/openid-connect/token`;

//     const body = new HttpParams()
//       .set('client_id', this.clientId)
//       .set('grant_type', 'refresh_token')
//       .set('refresh_token', refreshToken);

//     const headers = new HttpHeaders({
//       'Content-Type': 'application/x-www-form-urlencoded'
//     });

//     return this.http.post(tokenUrl, body.toString(), { headers }).pipe(
//       tap((response: any) => {
//         // Success! We have a new life.
//         if (response.access_token) {
//           localStorage.setItem('access_token', response.access_token);
//           // Keycloak often rotates the refresh token too, so update it if provided
//           if (response.refresh_token) {
//             localStorage.setItem('refresh_token', response.refresh_token);
//           }
//         }
//       })
//     );
//   }

//   logout() {
//     localStorage.clear();
//     sessionStorage.clear();
//     this.router.navigate(['/login']);
//   }

//   isLoggedIn(): boolean {
//     return !!localStorage.getItem('access_token');
//   }

//   getToken(): string | null {
//     return localStorage.getItem('access_token');
//   }

//   getUserRoles(): string[] {
//     const token = this.getToken();
//     if (!token) return [];
//     try {
//       const decoded: any = jwtDecode(token);
//       return decoded.realm_access?.roles || [];
//     } catch (e) {
//       console.error('Token decode error', e);
//       return [];
//     }
//   }

//   hasGroup(uiGroupName: string): boolean {
//     const userRoles = this.getUserRoles();

//     // 1. Super Admin Check (Optional: always true if admin)
//     if (userRoles.includes(ROLES.ADMIN)) return true;

//     // 2. Check Mapping
//     for (const role of userRoles) {
//       const allowedGroups = ROLE_PERMISSIONS[role];
//       if (allowedGroups && allowedGroups.includes(uiGroupName)) {
//         return true; 
//       }
//     }
//     return false;
//   }
// }









import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { PERMISSIONS } from './menu.groups'; // Import new config

// import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })

export class AuthService {
  private keycloakBase = 'http://10.1.0.7:8080/realms';
  private clientId = 'sdlc-client';

  // private keycloakBase = environment.keycloakBaseUrl;
  // private clientId = environment.clientId;

  constructor(private http: HttpClient, private router: Router) { }

  /*
  login(username: string, password: string, realm: string): Observable<any> {
    const tokenUrl = `${this.keycloakBase}/${realm}/protocol/openid-connect/token`;

    const body = new HttpParams()
      .set('client_id', this.clientId)
      .set('grant_type', 'password')
      .set('username', username)
      .set('password', password);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post(tokenUrl, body.toString(), { headers }).pipe(
      tap((response: any) => {
        if (response.access_token) {
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('refresh_token', response.refresh_token);
          sessionStorage.setItem('user', username);
          sessionStorage.setItem('currentRealm', realm);
        }
      })
    );
  }
    */


  login(username: string, password: string, realm: string): Observable<any> {
    // ✅ Changed: Route through your proxy to Flask instead of Keycloak directly
    const loginApiUrl = '/api/auth'; 
  
    // Send a simple JSON object to your Flask backend
    const body = {
      username: username,
      password: password,
      realm: realm
    };
  
    // No special headers needed for standard JSON
    return this.http.post(loginApiUrl, body).pipe(
      tap((response: any) => {
        // Flask will return the Keycloak token, save it exactly as before
        if (response.access_token) {
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('refresh_token', response.refresh_token);
          sessionStorage.setItem('user', username);
          sessionStorage.setItem('currentRealm', realm);
        }
      })
    );
  }


  /**
   * 2. REFRESH TOKEN: Called by Interceptor when 401 occurs.
   * Uses 'grant_type=refresh_token' to get a new access token without user input.
   */
  refreshToken(): Observable<any> {
    const refreshToken = localStorage.getItem('refresh_token');
    const realm = sessionStorage.getItem('currentRealm'); // We need the realm to know WHICH URL to hit

    if (!refreshToken || !realm) {
      // If we don't have these, we can't refresh. Force logout.
      this.logout();
      return throwError(() => 'No refresh token or realm found');
    }

    const tokenUrl = `${this.keycloakBase}/${realm}/protocol/openid-connect/token`;

    const body = new HttpParams()
      .set('client_id', this.clientId)
      .set('grant_type', 'refresh_token')
      .set('refresh_token', refreshToken);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post(tokenUrl, body.toString(), { headers }).pipe(
      tap((response: any) => {
        // Success! We have a new life.
        if (response.access_token) {
          localStorage.setItem('access_token', response.access_token);
          // Keycloak often rotates the refresh token too, so update it if provided
          if (response.refresh_token) {
            localStorage.setItem('refresh_token', response.refresh_token);
          }
        }
      })
    );
  }

  logout() {
    localStorage.clear();
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('access_token');
  }


  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * Checks if the user has a specific permission role in their token.
   */
  hasPermission(roleName: string): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const decoded: any = jwtDecode(token);
      // 'realm_access.roles' contains all roles, including the atomic ones inherited from composite roles
      const realmRoles = decoded.realm_access?.roles || [];
      return realmRoles.includes(roleName);
    } catch (e) {
      console.error('Token decode error', e);
      return false;
    }
  }
}