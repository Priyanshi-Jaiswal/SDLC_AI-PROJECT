import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { PERMISSIONS } from './menu.groups';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    // Re-use the same central logic: Do they have the 'Settings' group?
    if (this.authService.hasPermission(PERMISSIONS.SETTINGS)) {
      return true;
    }

    // If not, kick them out
    return this.router.parseUrl('/dashboard');
  }
}